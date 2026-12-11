-- Runs once, the first time the PostgreSQL data volume is created.
-- Creates the database that integration tests use, separate from gym_tracker.
CREATE DATABASE gym_tracker_test;
