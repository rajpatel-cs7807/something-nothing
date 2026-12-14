-- One visitor, so one row. "state" is the JSON document the frontend saves
-- (validated by JourneyState before it gets here). The certificate is issued once.
CREATE TABLE journey (
    id                    SMALLINT PRIMARY KEY,
    state                 TEXT NOT NULL,
    certificate_id        VARCHAR(32),
    certificate_issued_at TIMESTAMP WITH TIME ZONE,
    updated_at            TIMESTAMP WITH TIME ZONE NOT NULL
);

INSERT INTO journey (id, state, updated_at) VALUES (1, '{}', CURRENT_TIMESTAMP);
