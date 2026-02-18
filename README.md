# Social Media HQ

Personal desktop app for managing multiple social media accounts with AI-powered response assistance.

## Features
- **Multi-account management**: Stay logged into multiple accounts per platform
- **Isolated sessions**: Each account uses separate browser session
- **AI assistant**: Generate response suggestions using Claude
- **Simple setup**: JSON config file

## Setup
1. Clone repo
2. `npm install`
3. Edit `src/config.json` with your accounts
4. Add Anthropic API key to config
5. `npm start`

## Usage

### First Run
- Click any account button in left sidebar
- App creates isolated session for that account
- Log in normally in the embedded browser
- Session persists between app launches

### Switching Accounts
- Click different account button
- App loads that session instantly
- No logout/login needed

### AI Assistant
- Paste comment or message you're responding to
- Click "Generate Response"
- Copy suggested response
- Paste into social platform

## Built With
- Electron
- Anthropic Claude API

## License
MIT - Use at your own risk

Built by [@reli](https://twitter.com/reli) while launching [IntegrateAPI](https://integrateapi.io)
