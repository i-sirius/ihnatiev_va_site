(() => {
  const menuHtml = `
<nav>
  <a href="index.html" data-menu-home>Головна</a>
  <a href="activity1.html" data-menu-activity="1">Наука</a>
  <a href="activity2.html" data-menu-activity="2">Освіта</a>
  <a href="activity3.html" data-menu-activity="3">Церква</a>
  <a href="downloads.html" data-menu-downloads>Завантаження</a>
  <a href="search.html" data-menu-search>Пошук</a>
  <a href="contact.html" data-menu-contact>Контакти</a>
</nav>`;

  function init() {
    const menu = document.getElementById("menu");
    if (menu && !menu.querySelector("nav")) {
      menu.innerHTML = menuHtml;
    }
  }

  window.SiteMenuLoader = { init };
})();
