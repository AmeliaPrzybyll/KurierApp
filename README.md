# 📦 CourierApp – moja aplikacja kurierska

To jest moja własna aplikacja kurierska napisana w **React Native + Expo**. Projekt zrobiłam po to, żeby kurier mógł łatwiej zarządzać paczkami, widzieć trasę, robić zdjęcia przy dostawie i mieć wszystko w jednym miejscu.

Poniżej opisuję wszystko po ludzku — tak jakbym sama to pisała, bez zbędnych formalności. 😊

---

## 🚀 Co robi ta aplikacja?

Aplikacja pozwala kurierowi:

* **zalogować się** do swojego konta,
* **pobrać listę paczek** przypisanych do niego,
* **zobaczyć adres, opis i status każdej paczki**,
* **otworzyć trasę w Google/Apple Maps**, żeby łatwo dojechać,
* **zaznaczyć paczkę jako dostarczoną**,
* albo oznaczyć ją jako **niedostarczoną** razem z powodem,
* **zrobić zdjęcie paczki** prosto z aplikacji (np. pozostawionej pod drzwiami),
* **obejrzeć zdjęcie**, które zrobił,
* **zobaczyć paczki na mapie**, jeśli woli widok mapy zamiast listy,
* dostać **powiadomienia o delikatnych paczkach**,
* a także usłyszeć **komunikaty głosowe**, jeśli coś ważnego się wydarzy.

To wszystko działa zarówno **online**, jak i częściowo **offline** (statusy zapisują się lokalnie, a potem synchronizują się z serwerem).

---

## 🗺️ Główne funkcje

### ✔ Lista paczek

Wszystkie paczki przypisane do kuriera. Każdą można rozwinąć, żeby zobaczyć:

* przyciski map,
* statusy,
* przycisk zdjęcia,
* podgląd zdjęcia.

### ✔ Zdjęcia paczek

Kurier może zrobić zdjęcie aparatem.

* zdjęcia zapisują się lokalnie,
* pokazują się pod paczką po rozwinięciu,
* dostajemy powiadomienie i komunikat głosowy, że zdjęcie zapisano.

### ✔ Mapy

Po kliknięciu „Otwórz w mapach” aplikacja automatycznie wybiera:

* Google Maps (jeśli jest),
* Apple Maps na iOS,
* albo Google Maps w przeglądarce.

### ✔ Powiadomienia

Aplikacja wysyła powiadomienia dla:

* paczek delikatnych,
* dostarczenia paczki,
* zapisanego zdjęcia.

### ✔ Offline

Jeśli nie ma internetu:

* paczki dalej są widoczne (z pamięci telefonu),
* statusy zapisują się lokalnie,
* jak internet wróci → wysyłają się na serwer automatycznie.

---

## 🏗️ Backend

Całość łączy się z moim serwerem (API), który obsługuje:

* logowanie,
* listę paczek,
* aktualizacje statusów,
* zapamiętywanie zdjęć (jeśli to później dodam).

Serwer stoi za pośrednictwem **Ngrok**, więc mogę testować aplikację z dowolnego internetu.

---

## 📱 Technologie

* React Native (Expo)
* TypeScript
* Expo SDK
* expo-location
* expo-notifications
* expo-image-picker
* Mapy → react-native-maps
* AsyncStorage (pamięć lokalna)
* Ngrok (do tunelowania API)

---

## 🔧 Uruchamianie

1. Zainstaluj paczki:

   ```sh
   npm install
   ```
2. Włącz tunel ngrok do swojego backendu.
3. Ustaw **API_URL** w pliku `config/api.ts`.
4. Odpal Expo:

   ```sh
   npx expo start
   ```
5. Otwórz aplikację w Expo Go albo w Dev Build.

---

## ✨ Podsumowanie

To moja aplikacja kurierska, która ma ułatwić pracę kurierowi w życiu codziennym. Jest prosta w obsłudze, wygląda nowocześnie i automatyzuje rzeczy, które normalnie zajmowałyby sporo czasu.

