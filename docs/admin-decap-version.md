# Версія та цілісність Decap CMS

`/admin/` завантажує **Decap CMS 3.20.0 (MIT)** з точного URL unpkg. Це версія, на яку 28.12.2026 перенаправляв production-діапазон `^3.0.0`. Дистрибутив CDN побайтно збігається з `package/dist/decap-cms.js` із npm-архіву, звіреного з `dist.integrity` реєстру.

- SRI SHA-384 у HTML — `sha384-HwuwUUFG7xQ+KVx/w3JXTR0f8lFB70dK+z1dLpZcbwrE2d8r6b18AxDgX4iuUl12`.
- SHA-256 дистрибутива — `4dee00f3b9dac859ad589cdfe7a821eb38e7f6dc8ffd0da7b21e6a0ef248b4d8`.
- `crossorigin="anonymous"` дозволяє перевірку SRI через CORS. Якщо файл відрізняється або CDN недоступний, панель не завантажиться.
- Локальна копія дала б незалежність від CDN, але потребувала б зберігати дистрибутив і ліцензію та оновлювати їх разом. Точний CDN URL із SRI зберігає наявну схему підключення.

## Оновлення та відкат

1. Перевірити [релізи й advisories Decap](https://github.com/decaporg/decap-cms/security/advisories) для вибраної версії та компонентів, які вона включає.
2. Завантажити точний npm-архів і CDN-файл. Звірити архів із `dist.integrity`, порівняти байти дистрибутивів і обчислити SRI SHA-384 із CDN-файлу.
3. Одночасно оновити URL та `integrity` в `admin/index.html` і контрольні суми в цьому документі. Зберегти `crossorigin="anonymous"`.
4. Перевірити завантаження в браузері, вхід GitHub, відкриття наявних записів і сценарій чернетки в ізольованій копії. Див. [перевірки CMS](admin-test-checklist.md).
5. Для відкату відновити попередню перевірену пару «точний URL + SRI» та її контрольні суми. Відкат до діапазону версій знову дозволив би неперевірені оновлення.

Відомі advisories щодо [JavaScript front matter](https://github.com/decaporg/decap-cms/security/advisories/GHSA-fmjm-vjmx-5xhq), [перегляду SVG](https://github.com/decaporg/decap-cms/security/advisories/GHSA-qf66-gqh8-qvrh) та [HTML у прев’ю Markdown](https://github.com/decaporg/decap-cms/security/advisories/GHSA-38w6-4fqr-x68q) охоплюють попередні версії. [Окремий advisory локального проксі](https://github.com/decaporg/decap-cms/security/advisories/GHSA-g884-37w2-8475) стосується `decap-server`, який не завантажується production-панеллю.
