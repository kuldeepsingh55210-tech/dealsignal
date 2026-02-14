# Copilot / AI Agent Instructions — DealSignal

Purpose: give an AI agent the minimum, actionable knowledge to be productive in this repo.

Quick start
- Frontend (Flutter):
  - Install deps: `flutter pub get`
  - Run on device: `flutter run -d <device-id>`
  - Run tests: `flutter test`
- Backend (WhatsApp automation):
  - Install deps and start: `cd backend && npm install && npm start`
  - WhatsApp auth files are stored under `auth_info_baileys/` (do not delete).

Big picture architecture
- UI: Flutter app in [lib/main.dart](../lib/main.dart) — single-process client with screens and a local `UserService` ChangeNotifier.
- Models: canonical types live in [lib/models/lead.dart](../lib/models/lead.dart) (enums + `Lead`).
- Local state/service: singleton `UserService` implements lead logic and mock data: [lib/data/user_service.dart](../lib/data/user_service.dart).
- Backend: Node.js process in [backend/whatsapp.js](../backend/whatsapp.js) using `@whiskeysockets/baileys` and `socket.io`.

Key data flows & integration points
- Incoming WhatsApp messages are received in `backend/whatsapp.js` via Baileys `messages.upsert`. The backend emits socket.io events:
  - `qr` — when a QR string is available (printed to terminal and emitted).
  - `connection_status` — emits `connected` when WA connects.
  - (commented) `new_message` — place to emit parsed messages for frontend consumption.
- Frontend currently uses in-process `UserService` and mock leads; there is no built-in socket.io client yet. To integrate real leads:
  - Add a Dart Socket.IO client (package: `socket_io_client`) and subscribe to `qr`, `connection_status`, and `new_message`.
  - Map incoming messages to `UserService.createLead(...)` and set `LeadSource.whatsapp`.

Project-specific patterns and conventions
- Singleton ChangeNotifier: `UserService` is a private-constructor singleton (`UserService._internal()` + factory) — use `UserService()` to access.
- Lead qualification: business logic lives in `_qualifyLead` and uses `_hotLeadThreshold` (see `lib/data/user_service.dart`) — update this constant to change hot/warm thresholds.
- Routing: named routes are registered in `lib/main.dart`; `onGenerateRoute` handles `'/lead_detail'` by passing a `Lead` object.
- Models: immutable `Lead` with a `copyWith()` helper in `lib/models/lead.dart`.

Files to inspect when changing behavior
- [lib/main.dart](../lib/main.dart)
- [lib/data/user_service.dart](../lib/data/user_service.dart)
- [lib/models/lead.dart](../lib/models/lead.dart)
- [backend/whatsapp.js](../backend/whatsapp.js)
- [backend/package.json](../backend/package.json)

Debugging & developer workflows
- To reproduce WA login flow: start backend (`npm start`) and watch terminal QR; the server emits the QR via socket.io.
- For frontend UI debugging use `flutter run` in debug mode and Flutter DevTools (or Android Studio/VS Code debug).
- Tests: `flutter test` runs widget tests in [test/widget_test.dart](../test/widget_test.dart).

Safety & persistence notes
- `auth_info_baileys/` contains WhatsApp auth; treat as sensitive — do not commit or delete during reconnects.
- Backend opens CORS `origin: '*'` in dev mode — be cautious before enabling in production.

Typical agent tasks (examples)
- Wire socket.io client into Flutter: add `socket_io_client` and forward `new_message` → `UserService.createLead`.
- Replace mock seed data in `UserService._generateMockData()` with real sync from backend API/socket.
- Expose hot-lead notifications to UI by subscribing to `UserService.onHotLeadReceived`.

If anything in these instructions is unclear or you want me to expand a section (e.g., add code snippets for the socket client or a sample `createLead` mapping), tell me which part and I will iterate.
