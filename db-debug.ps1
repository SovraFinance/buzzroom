$env:Path += ";C:\Program Files\PostgreSQL\18\bin"
$env:PGPASSWORD = "Bzr!dev2026"
Write-Output "=== articles without cover:"
$query = "SELECT title FROM articles WHERE status='PUBLISHED' AND (""coverMediaId"" IS NULL OR ""coverMediaId"" NOT IN (SELECT id FROM media_assets))"
psql -U buzzroom -h localhost -d buzzroom -tAc $query
Write-Output "=== microblogs missing author/cover:"
$query2 = "SELECT title, ""authorId"" IS NULL AS noauthor, ""coverMediaId"" IS NULL AS nocover FROM microblogs WHERE ""deletedAt"" IS NULL AND (""authorId"" IS NULL OR ""coverMediaId"" IS NULL)"
psql -U buzzroom -h localhost -d buzzroom -tAc $query2
Write-Output "=== short content articles:"
$query3 = "SELECT title, length(content) FROM articles WHERE status='PUBLISHED' AND length(content) < 800"
psql -U buzzroom -h localhost -d buzzroom -tAc $query3
Write-Output "=== authors without articles:"
$query4 = "SELECT a.name FROM authors a WHERE NOT EXISTS (SELECT 1 FROM articles art WHERE art.""authorId"" = a.id AND art.status='PUBLISHED')"
psql -U buzzroom -h localhost -d buzzroom -tAc $query4
