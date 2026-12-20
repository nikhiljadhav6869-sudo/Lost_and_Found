CREATE TABLE return_certificates (
    id TEXT PRIMARY KEY,
    claimId TEXT NOT NULL UNIQUE REFERENCES claims(id) ON DELETE CASCADE,
    issued INTEGER NOT NULL
);
