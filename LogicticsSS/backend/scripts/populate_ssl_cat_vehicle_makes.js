require('dotenv').config();
const pool = require('../src/config/db');

const makesData = [
{ id: 1, marca: 'Acura', pais: 'Japón', flag: '🇯🇵', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 2, marca: 'Alfa Romeo', pais: 'Italia', flag: '🇮🇹', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 3, marca: 'Aluma', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 4, marca: 'American Coach', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 1 },
{ id: 5, marca: 'Aprilia', pais: 'Italia', flag: '🇮🇹', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 6, marca: 'Arctic Cat', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 7, marca: 'Argo', pais: 'Canadá', flag: '🇨🇦', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 8, marca: 'Aston Martin', pais: 'Reino Unido', flag: '🇬🇧', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 9, marca: 'ATC', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 1 },
{ id: 10, marca: 'Audi', pais: 'Alemania', flag: '🇩🇪', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 11, marca: 'Bentley', pais: 'Reino Unido', flag: '🇬🇧', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 12, marca: 'BMW', pais: 'Alemania', flag: '🇩🇪', is_auto: 1, is_moto: 1, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 13, marca: 'Bobcat', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 14, marca: 'Buick', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 15, marca: 'Cadillac', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 16, marca: 'Can-Am', pais: 'Canadá', flag: '🇨🇦', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 17, marca: 'CFMOTO', pais: 'China', flag: '🇨🇳', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 18, marca: 'Chevrolet', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 19, marca: 'Chrysler', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 20, marca: 'Continental Cargo', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 21, marca: 'CrossRoads', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 1 },
{ id: 22, marca: 'DAF', pais: 'Países Bajos', flag: '🇳🇱', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 23, marca: 'Diamond C', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 24, marca: 'Dodge', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 25, marca: 'Ducati', pais: 'Italia', flag: '🇮🇹', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 26, marca: 'Dorsey', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 27, marca: 'East', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 28, marca: 'Entegra Coach', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 1 },
{ id: 29, marca: 'EnTrans', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 30, marca: 'Felling', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 31, marca: 'Ferrari', pais: 'Italia', flag: '🇮🇹', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 32, marca: 'FIAT', pais: 'Italia', flag: '🇮🇹', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 33, marca: 'Fisker', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 34, marca: 'Fontaine', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 35, marca: 'Ford', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 36, marca: 'Freightliner', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 37, marca: 'Fruehauf', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 38, marca: 'GASGAS', pais: 'España', flag: '🇪🇸', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 39, marca: 'Genesis', pais: 'Corea del Sur', flag: '🇰🇷', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 40, marca: 'GMC', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 41, marca: 'Great Dane', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 42, marca: 'Harley-Davidson', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 43, marca: 'Hino', pais: 'Japón', flag: '🇯🇵', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 44, marca: 'Honda', pais: 'Japón', flag: '🇯🇵', is_auto: 1, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 45, marca: 'Husqvarna', pais: 'Suecia', flag: '🇸🇪', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 46, marca: 'Hyundai', pais: 'Corea del Sur', flag: '🇰🇷', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 47, marca: 'Hyundai Translead', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 48, marca: 'INEOS', pais: 'Reino Unido', flag: '🇬🇧', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 49, marca: 'INFINITI', pais: 'Japón', flag: '🇯🇵', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 50, marca: 'International', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 51, marca: 'Isuzu', pais: 'Japón', flag: '🇯🇵', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 52, marca: 'Indian Motorcycle', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 53, marca: 'Jaguar', pais: 'Reino Unido', flag: '🇬🇧', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 54, marca: 'Jayco', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 1 },
{ id: 55, marca: 'Jeep', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 56, marca: 'John Deere', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 57, marca: 'Kayo', pais: 'China', flag: '🇨🇳', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 58, marca: 'Kawasaki', pais: 'Japón', flag: '🇯🇵', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 59, marca: 'Karma', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 60, marca: 'Kenworth', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 61, marca: 'Kia', pais: 'Corea del Sur', flag: '🇰🇷', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 62, marca: 'KTM', pais: 'Austria', flag: '🇦🇹', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 63, marca: 'Kubota', pais: 'Japón', flag: '🇯🇵', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 64, marca: 'Kymco', pais: 'Taiwán', flag: '🇹🇼', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 65, marca: 'Lamborghini', pais: 'Italia', flag: '🇮🇹', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 66, marca: 'Land Rover', pais: 'Reino Unido', flag: '🇬🇧', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 67, marca: 'Lexus', pais: 'Japón', flag: '🇯🇵', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 68, marca: 'Lincoln', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 69, marca: 'LiveWire', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 70, marca: 'Lotus', pais: 'Reino Unido', flag: '🇬🇧', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 71, marca: 'Lucid', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 72, marca: 'Mack', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 73, marca: 'MAC Trailer', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 74, marca: 'Manac', pais: 'Canadá', flag: '🇨🇦', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 75, marca: 'Maserati', pais: 'Italia', flag: '🇮🇹', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 76, marca: 'Mazda', pais: 'Japón', flag: '🇯🇵', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 77, marca: 'McLaren', pais: 'Reino Unido', flag: '🇬🇧', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 78, marca: 'Mercedes-Benz', pais: 'Alemania', flag: '🇩🇪', is_auto: 1, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 79, marca: 'MINI', pais: 'Reino Unido', flag: '🇬🇧', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 80, marca: 'Mitsubishi', pais: 'Japón', flag: '🇯🇵', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 81, marca: 'Newmar', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 1 },
{ id: 82, marca: 'Nissan', pais: 'Japón', flag: '🇯🇵', is_auto: 1, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 83, marca: 'Peterbilt', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 84, marca: 'PJ Trailers', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 85, marca: 'Polaris', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 86, marca: 'Polestar', pais: 'Suecia', flag: '🇸🇪', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 87, marca: 'Porsche', pais: 'Alemania', flag: '🇩🇪', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 88, marca: 'Prevost', pais: 'Canadá', flag: '🇨🇦', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 1 },
{ id: 89, marca: 'RAM', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 90, marca: 'Reitnouer', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 91, marca: 'Rezvani', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 92, marca: 'Rivian', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 93, marca: 'Royal Enfield', pais: 'India', flag: '🇮🇳', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 94, marca: 'Rolls-Royce', pais: 'Reino Unido', flag: '🇬🇧', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 95, marca: 'Scania', pais: 'Suecia', flag: '🇸🇪', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 96, marca: 'Segway', pais: 'China', flag: '🇨🇳', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 97, marca: 'Smart', pais: 'Alemania', flag: '🇩🇪', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 98, marca: 'Spartan', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 1 },
{ id: 99, marca: 'Stoughton', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 100, marca: 'Strick', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 101, marca: 'Subaru', pais: 'Japón', flag: '🇯🇵', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 102, marca: 'Suzuki', pais: 'Japón', flag: '🇯🇵', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 103, marca: 'Sur-Ron', pais: 'China', flag: '🇨🇳', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 104, marca: 'Talaria', pais: 'China', flag: '🇨🇳', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 105, marca: 'Tesla', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 1, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 106, marca: 'Thor Motor Coach', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 1 },
{ id: 107, marca: 'Timpte', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 108, marca: 'Toyota', pais: 'Japón', flag: '🇯🇵', is_auto: 1, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 109, marca: 'Trail King', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 110, marca: 'Transcraft', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 111, marca: 'Tremcar', pais: 'Canadá', flag: '🇨🇦', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 112, marca: 'Triumph', pais: 'Reino Unido', flag: '🇬🇧', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 113, marca: 'Utility', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 114, marca: 'Vanguard', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 115, marca: 'VinFast', pais: 'Vietnam', flag: '🇻🇳', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 116, marca: 'Volkswagen', pais: 'Alemania', flag: '🇩🇪', is_auto: 1, is_moto: 0, is_camion: 0, is_atv: 0, is_rv: 0 },
{ id: 117, marca: 'Volvo', pais: 'Suecia', flag: '🇸🇪', is_auto: 1, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 118, marca: 'Wabash', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 119, marca: 'Wells Cargo', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 120, marca: 'Western Star', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 121, marca: 'Wilson Trailer', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 0, is_camion: 1, is_atv: 0, is_rv: 0 },
{ id: 122, marca: 'Yamaha', pais: 'Japón', flag: '🇯🇵', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 1, is_rv: 0 },
{ id: 123, marca: 'Zero', pais: 'Estados Unidos', flag: '🇺🇸', is_auto: 0, is_moto: 1, is_camion: 0, is_atv: 0, is_rv: 0 }
];

async function run() {
  try {
    console.log('Truncating table "SSL_CAT_VEHICLE_MAKES" (and cascading)...');
    await pool.query('TRUNCATE TABLE "SSL_CAT_VEHICLE_MAKES" RESTART IDENTITY CASCADE;');

    console.log('Adding new columns to "SSL_CAT_VEHICLE_MAKES"...');
    const alterQuery = `
      ALTER TABLE "SSL_CAT_VEHICLE_MAKES"
      ADD COLUMN IF NOT EXISTS pais VARCHAR(100),
      ADD COLUMN IF NOT EXISTS flag VARCHAR(10),
      ADD COLUMN IF NOT EXISTS is_auto BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS is_moto BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS is_camion BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS is_atv BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS is_rv BOOLEAN DEFAULT false;
    `;
    await pool.query(alterQuery);

    console.log('Inserting data...');
    let insertQuery = 'INSERT INTO "SSL_CAT_VEHICLE_MAKES" (id, make_id, name, pais, flag, is_auto, is_moto, is_camion, is_atv, is_rv, active) VALUES ';
    const values = [];
    makesData.forEach((make, index) => {
      // make_id is required and unique, we can just use the lowercase name or the id as string
      const makeIdStr = make.marca.toLowerCase().replace(/\\s+/g, '-');
      values.push(`(${make.id}, '${makeIdStr}', '${make.marca.replace(/'/g, "''")}', '${make.pais}', '${make.flag}', ${make.is_auto === 1}, ${make.is_moto === 1}, ${make.is_camion === 1}, ${make.is_atv === 1}, ${make.is_rv === 1}, true)`);
    });
    insertQuery += values.join(', ') + ';';

    await pool.query(insertQuery);
    
    // Reset sequence so future inserts work properly
    await pool.query('SELECT setval(\'"SSL_CAT_VEHICLE_MAKES_id_seq"\', (SELECT MAX(id) FROM "SSL_CAT_VEHICLE_MAKES"));');

    // Clean up the mistakenly created lowercase table
    await pool.query('DROP TABLE IF EXISTS ssl_cat_vehicle_makes;');

    console.log('Table populated successfully with ' + makesData.length + ' records.');
  } catch (error) {
    console.error('Error in script:', error);
  } finally {
    process.exit(0);
  }
}

run();
