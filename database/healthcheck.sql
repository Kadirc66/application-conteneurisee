SELECT 1 as health_check;

SELECT COUNT(*) as table_exists 
FROM information_schema.tables 
WHERE table_name = 'items' AND table_schema = 'public';

SELECT COUNT(*) as record_count FROM items;