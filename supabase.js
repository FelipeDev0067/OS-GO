const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ quiet: true });

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
  throw new Error('Defina SUPABASE_URL e SUPABASE_KEY no arquivo .env');
}

module.exports = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY, {
  auth: { persistSession: false }
});
