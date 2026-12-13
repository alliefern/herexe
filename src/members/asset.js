// Public images live in /public/members. BASE_URL makes them work at / and in relative (artifact) builds.
export const asset = (name) => import.meta.env.BASE_URL + 'members/' + name
