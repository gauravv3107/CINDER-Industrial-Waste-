CINDER Green Jobs blank-page fix

This is a small corrective patch for two frontend files only.
It restores a defensive fallback for profiles without topTravelSkills and
restores topTravelSkills to the default technician profile. It keeps the
saved-radius implementation from the previous data patch.

Apply by extracting this ZIP directly into the root of the CINDER project
(the same folder that contains package.json, client/, and server/), allowing
it to overwrite the two matching files. Do not replace the entire project.

Then stop and restart the Vite/dev processes. No database seed or npm install
command is required for this blank-page correction.
