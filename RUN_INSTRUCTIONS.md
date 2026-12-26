# How to Run the Application

## For PowerShell Execution Policy Issues

If you encounter PowerShell execution policy errors when running `npm` commands, use one of these alternatives:

### Option 1: Use the batch file (Easiest)
```cmd
dev.bat
```

### Option 2: Use the npm:cmd script
```cmd
npm run dev:cmd
```

### Option 3: Run directly with node
```cmd
node node_modules/vite/bin/vite.js
```

### Option 4: Set ExecutionPolicy temporarily (if you need npm commands)
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
npm run dev
```

## Important Notes

1. **Events, home banner, galleries and registration links**: All set on the admin page (its address is in `src/lib/desk.ts`), kept in Supabase. The tables come from `supabase/fest_links.sql`, then `supabase/site_events.sql`. To make someone an admin, see the top of `fest_links.sql`. `.env` can point the site at another Supabase project with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

2. **Port**: The app runs on port 8080 by default, or 8081 if 8080 is in use.

3. **Contact form**: Messages go to the IEDC Gmail through formsubmit.co. The first message sent makes it email that inbox a link to confirm; nothing is delivered until that is pressed. The address is in `src/lib/contact.ts`.

## Development

- Install dependencies: `npm install` (or `node node_modules/npm/bin/npm-cli.js install` if you have policy issues)
- Start dev server: Use one of the methods above
- Build for production: `npm run build` (or use node directly)
