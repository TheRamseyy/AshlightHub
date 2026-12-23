# Security

- The page runs one script, `js/main.js`, from this site. The Content-Security-Policy tag in `index.html` blocks
  every other script, style file, picture host and connection.
- It reads only `data/ashlight.json` from this site. There is no sign-in, form, cookie or tracking.
- All text from the data file is escaped before it goes on the page, and links must start with `https://`.
- On load it deletes what the old crafting site kept in the browser (craft list, prices, sign-in).
- Nothing secret belongs in this repo. The old Supabase project (sign-in and suggestions) is no longer used
  by the site; delete it in the Supabase dashboard when you no longer need its data.
