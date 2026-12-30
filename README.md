# Пернатый дозор v5.0 — Android Mobile Port

Мобильный порт игры на базе **Capacitor 6 + HTML5 Canvas + Matter.js + PeerJS (WebRTC)**.

## Что адаптировано под Android
- **Онлайн-дуэль по 6-значному коду комнаты** через PeerJS (WebRTC) с вводом ника и копированием кода.
- **Сенсорное управление:** увеличенный радиус захвата рогатки, зум двумя пальцами (*pinch-to-zoom*), кнопки `+` / `−` в HUD, свайп для осмотра карты.
- **Редактор уровней:** прокрутка палитры пальцем, установка блоков касанием, экспорт JSON с копированием в буфер.
- **Полноэкранный альбомный режим (`sensorLandscape`)**, отступы под вырез камеры (`safe-area`), пауза звука при сворачивании, поддержка аппаратной кнопки «Назад».
- **Кастомная иконка приложения** (бордовая птица) для всех плотностей экрана Android.

## Как получить готовый `.apk` бесплатно через GitHub Actions (без Android Studio)
1. Создай новый репозиторий на GitHub (можно **Private**).
2. Распакуй этот архив и загрузи все файлы **из папки `featherwatch-mobile-v5`** в корень репозитория (убедись, что папка `.github/workflows/build-apk.yml` попала в репозиторий — на GitHub удобно заливать через `git push` или GitHub Desktop).
3. Открой вкладку **Actions** в репозитории → дождись завершения сборки **Build Android APK** (3–4 минуты).
4. Нажми на завершённый запуск → внизу в разделе **Artifacts** скачай `Featherwatch-Mobile-v5.0-APK`, распакуй и установи `.apk` на телефон.

## Сборка локально (если установлен Android Studio)
```bash
npm install
npm run prepare:web
npx cap add android
npm run android:patch
npx cap sync android
cd android && ./gradlew assembleDebug
```
Готовый файл появится по пути `android/app/build/outputs/apk/debug/app-debug.apk`.
