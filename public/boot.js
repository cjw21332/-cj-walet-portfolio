// Runs before first paint: applies the visitor's saved light and motion choices so nothing flashes.
(function () {
  var root = document.documentElement, get = function (k) { try { return localStorage.getItem(k) } catch (e) { return null } }
  root.classList.add('js')
  if (get('theme') === 'light') { root.classList.add('light'); document.querySelector('meta[name=theme-color]').content = '#eef3fc' }
  // Motion is on for everyone; only the visitor's own choice turns it off.
  if (get('motion') === 'off' || /[?&]motion=off/.test(location.search)) root.classList.add('reduce-motion')
  else root.classList.add('scene-soon') // the live scene is on its way, so do not fetch the still pictures yet
})()
