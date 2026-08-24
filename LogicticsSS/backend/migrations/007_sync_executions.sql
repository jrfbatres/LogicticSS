-- 007_sync_executions.sql
-- Tabla para registrar el historial de las sincronizaciones (Cron y Manual)

CREATE TABLE "SSL_SYNC_EXECUTIONS" (
    id SERIAL PRIMARY KEY,
    run_id VARCHAR(50) NOT NULL, -- UUID para agrupar tareas bajo una misma ejecución
    carrier VARCHAR(50) NOT NULL,
    catalog VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL, -- SUCCESS, FAILED, RUNNING
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    duration_ms INTEGER,
    records_read INTEGER DEFAULT 0,
    records_inserted INTEGER DEFAULT 0,
    records_updated INTEGER DEFAULT 0,
    records_deactivated INTEGER DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_ssl_sync_exec_run_id ON "SSL_SYNC_EXECUTIONS"(run_id);
CREATE INDEX idx_ssl_sync_exec_status ON "SSL_SYNC_EXECUTIONS"(status);
