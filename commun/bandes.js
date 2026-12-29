/* a part de la page : charge la photo 4K, la dechiffre et la coupe en bandes, une a la fois, a la demande. La page ne se bloque jamais */
let m, j = 0; const pas = 128;
onmessage = async e => {
  try {
    if (e.data) { const r = await fetch(e.data); if (!r.ok) throw Error(r.status); m = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }) }
    if (j >= m.height) { m.close(); return postMessage({ fin: true }) }
    const p = await createImageBitmap(m, 0, j, m.width, pas); postMessage({ p, j, n: m.width }, [p]); j += pas;
  } catch (x) { postMessage({ erreur: x.message }) }
};
