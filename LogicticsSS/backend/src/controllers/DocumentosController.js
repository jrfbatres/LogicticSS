const pool = require('../config/db');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();

const STORAGE_PATH = process.env.DOCUMENT_STORAGE_PATH || path.join(__dirname, '../../uploads/expedientes');
const IMAGE_MAX_DIMENSION = parseInt(process.env.IMAGE_MAX_DIMENSION) || 2000;
const THUMBNAIL_MAX_DIMENSION = parseInt(process.env.THUMBNAIL_MAX_DIMENSION) || 400;
const WEBP_QUALITY = parseInt(process.env.IMAGE_WEBP_QUALITY) || 80;

// Ensure storage path exists
if (!fs.existsSync(STORAGE_PATH)) {
  fs.mkdirSync(STORAGE_PATH, { recursive: true });
}

class DocumentosController {
  
  static async uploadDocument(req, res) {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const { expediente_documento_id } = req.body;
    if (!expediente_documento_id) {
      return res.status(400).json({ success: false, message: 'Falta expediente_documento_id' });
    }

    let client;
    try {
      client = await pool.connect();
      
      // Obtener datos del expediente para la ruta
      const docResult = await client.query(`
        SELECT ed.id, e.numero_expediente, td.codigo as tipo_doc_codigo
        FROM ssl_expediente_documentos ed
        JOIN ssl_expedientes e ON ed.expediente_id = e.id
        JOIN ssl_cat_tipo_documento td ON ed.tipo_documento_id = td.id
        WHERE ed.id = $1
      `, [expediente_documento_id]);

      if (docResult.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Documento de expediente no encontrado' });
      }

      const docInfo = docResult.rows[0];
      const year = new Date().getFullYear().toString();
      const relativeDir = path.join(year, docInfo.numero_expediente, docInfo.tipo_doc_codigo.toLowerCase());
      const absoluteDir = path.join(STORAGE_PATH, relativeDir);

      if (!fs.existsSync(absoluteDir)) {
        fs.mkdirSync(absoluteDir, { recursive: true });
      }

      const fileBuffer = req.file.buffer;
      const originalName = req.file.originalname;
      const mimeType = req.file.mimetype;
      const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      
      const fileId = uuidv4();
      let finalFileName = '';
      let thumbFileName = '';
      let extension = path.extname(originalName).toLowerCase();
      let width = null;
      let height = null;
      let fileSize = fileBuffer.length;
      
      if (mimeType.startsWith('image/')) {
        finalFileName = `${fileId}.webp`;
        thumbFileName = `${fileId}_thumb.webp`;
        extension = '.webp';
        
        // Optimizar y guardar imagen original
        const imgInfo = await sharp(fileBuffer)
          .rotate() // auto-orient based on EXIF
          .resize({ width: IMAGE_MAX_DIMENSION, height: IMAGE_MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: WEBP_QUALITY })
          .toFile(path.join(absoluteDir, finalFileName));
          
        width = imgInfo.width;
        height = imgInfo.height;
        fileSize = imgInfo.size;
        
        // Thumbnail
        await sharp(fileBuffer)
          .rotate()
          .resize({ width: THUMBNAIL_MAX_DIMENSION, height: THUMBNAIL_MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 70 })
          .toFile(path.join(absoluteDir, thumbFileName));

      } else {
        // Guardar tal cual (e.g. PDF)
        finalFileName = `${fileId}${extension}`;
        fs.writeFileSync(path.join(absoluteDir, finalFileName), fileBuffer);
      }

      const relativeFilePath = path.join(relativeDir, finalFileName).replace(/\\/g, '/');
      const relativeThumbPath = thumbFileName ? path.join(relativeDir, thumbFileName).replace(/\\/g, '/') : null;

      const insertResult = await client.query(`
        INSERT INTO ssl_documento_archivos 
        (expediente_documento_id, nombre_original, nombre_archivo, ruta_archivo, ruta_thumbnail, mime_type, extension, tamano_bytes, ancho, alto, hash_archivo)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *
      `, [
        expediente_documento_id, originalName, finalFileName, relativeFilePath, relativeThumbPath,
        mimeType.startsWith('image/') ? 'image/webp' : mimeType,
        extension, fileSize, width, height, hash
      ]);

      // Marcar documento como RECIBIDO si no lo estaba
      await client.query(`UPDATE ssl_expediente_documentos SET estado = 'RECIBIDO' WHERE id = $1 AND estado != 'VALIDADO'`, [expediente_documento_id]);

      res.status(201).json({ success: true, data: insertResult.rows[0] });

    } catch (error) {
      console.error('Error uploading document:', error);
      res.status(500).json({ success: false, message: 'Error interno del servidor' });
    } finally {
      if (client) client.release();
    }
  }

  static async serveDocument(req, res) {
    const { id } = req.params;
    let client;
    try {
      client = await pool.connect();
      const result = await client.query(`SELECT ruta_archivo, mime_type FROM ssl_documento_archivos WHERE id = $1 AND activo = true`, [id]);
      
      if (result.rows.length === 0) {
        return res.status(404).send('Not found');
      }

      const { ruta_archivo, mime_type } = result.rows[0];
      const absolutePath = path.join(STORAGE_PATH, ruta_archivo);
      
      if (fs.existsSync(absolutePath)) {
        res.setHeader('Content-Type', mime_type);
        res.sendFile(absolutePath);
      } else {
        res.status(404).send('File missing on disk');
      }
    } catch (error) {
      console.error(error);
      res.status(500).send('Server Error');
    } finally {
      if (client) client.release();
    }
  }

  static async serveThumbnail(req, res) {
    const { id } = req.params;
    let client;
    try {
      client = await pool.connect();
      const result = await client.query(`SELECT ruta_thumbnail, ruta_archivo FROM ssl_documento_archivos WHERE id = $1 AND activo = true`, [id]);
      
      if (result.rows.length === 0) {
        return res.status(404).send('Not found');
      }

      const row = result.rows[0];
      const relativePath = row.ruta_thumbnail || row.ruta_archivo; 
      
      if (!relativePath) return res.status(404).send('Not found');

      const absolutePath = path.join(STORAGE_PATH, relativePath);
      
      if (fs.existsSync(absolutePath)) {
        res.setHeader('Content-Type', 'image/webp'); // Assuming thumbs are webp or fallback to file mime
        res.sendFile(absolutePath);
      } else {
        res.status(404).send('File missing on disk');
      }
    } catch (error) {
      console.error(error);
      res.status(500).send('Server Error');
    } finally {
      if (client) client.release();
    }
  }
}

module.exports = DocumentosController;
