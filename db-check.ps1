$env:Path += ";C:\Program Files\PostgreSQL\18\bin"
$env:PGPASSWORD = "Bzr!dev2026"
$query = "SELECT title, status, slug FROM articles WHERE title LIKE 'Workflow%' OR title LIKE 'Lifecycle%' OR title LIKE 'Scheduler%' OR title LIKE 'Duplicate%'"
psql -U buzzroom -h localhost -d buzzroom -tAc $query
