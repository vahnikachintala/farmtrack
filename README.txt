FarmTrack PWA setup

1) Install Node.js if it is not already installed.
2) Open Terminal and cd into this FarmTrack folder.
3) Run: npm install
4) Create a .env file by copying .env.example, then add your PlantNet API key. Keep the real .env private.
5) Run: npm start
6) Open http://localhost:3000 in your browser.

For PWA installation, use a browser on localhost (or deploy to HTTPS). On Chrome desktop, use the install icon in the address bar/menu. On Android, use Install app / Add to Home screen. iPhone/iPad: open in Safari, Share, Add to Home Screen.

The service worker caches the frontend shell. Plant identification requires internet and the backend/API key.
