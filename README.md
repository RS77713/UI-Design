# StockStart

StockStart is a beginner-friendly React Native and Expo prototype for learning basic stock-market interactions. The same source runs as a responsive web app and on Android or iOS through Expo.

The prototype includes:

- a small stock watchlist;
- company search and simple explanations;
- simulated portfolio purchases;
- practice price alerts;
- responsive desktop and mobile layouts.

All prices are static demonstration values adapted from an earlier Stock King sample dataset. The prototype does not connect to a brokerage, execute real trades, send notifications or provide financial advice.

## Run in a browser

On Windows, double-click `Start StockStart.cmd`. It installs dependencies when needed and starts the browser version.

The equivalent terminal commands are:

```powershell
npm install
npm run web
```

## Run on a phone

Start Expo and scan the QR code using Expo Go:

```powershell
npm start
```

## Build the static web version

```powershell
npm run build:web
```

## Deploy to Render

StockStart includes `render.yaml` for a Render Static Site deployment.

1. Push the `StockStart` folder to a GitHub repository.
2. In Render, choose **New → Blueprint** and connect that repository.
3. Render reads `render.yaml`, builds the Expo web export and publishes the `dist` folder.
4. After the deploy succeeds, Render provides a public `stockstart.onrender.com` style URL. The exact subdomain depends on availability.

If you prefer **New → Static Site** instead of a Blueprint, use:

- Build command: `npm ci && npm run build`
- Publish directory: `dist`

No start command or web service is required because the result is a static site.

## License

Copyright (C) 2026 Edgars Mihailovskis.

StockStart is licensed under the GNU General Public License version 3 only (`GPL-3.0-only`). See `LICENSE` for the complete license text.
