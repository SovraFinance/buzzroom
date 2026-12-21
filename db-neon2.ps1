$env:Path += ";C:\Program Files\PostgreSQL\18\bin"
$env:PGPASSWORD = "npg_GNXtmVf3EK0o"
$sql = @"
SELECT (SELECT count(*) FROM media_assets) AS assets,
       (SELECT count(*) FROM media_assets WHERE ""coverMediaId"" IS NOT NULL OR true) AS all_assets,
       (SELECT count(*) FROM articles WHERE ""coverMediaId"" IS NULL AND ""deletedAt"" IS NULL) AS articles_no_cover,
       (SELECT count(*) FROM media_blobs) AS blobs;
"@
$sql | Out-File -Encoding ascii -FilePath "$env:TEMP\neon-verify2.sql"
psql "postgresql://neondb_owner:npg_GNXtmVf3EK0o@ep-broad-hat-biukfzkl-pooler.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require" -f "$env:TEMP\neon-verify2.sql"
