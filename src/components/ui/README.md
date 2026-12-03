# UI primitives

## CopyButton

**Любое копирование в кабинете — только через `CopyButton`** (или `useCopyToClipboard` /
`copyToClipboard` из этого каталога, если поверхность не кнопка, например пункт тулбара).

Не вызывайте `navigator.clipboard.writeText` и `document.execCommand("copy")` напрямую
из feature-компонентов. Исключение: реализация хоста мини-приложения
(`src/lib/mini-app/host.ts`) — там clipboard остаётся в API хоста, а UI всё равно
показывает результат через `CopyButton` (`copyFn`).
