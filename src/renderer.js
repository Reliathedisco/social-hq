let config;
let currentPlatform = null;
let currentAccount = null;

async function init() {
  config = await window.electronAPI.getConfig();
  renderAccountGrid();
  setupAIAssistant();
  setupAddPlatformButton();
}

function renderAccountGrid() {
  const grid = document.getElementById('accountGrid');
  grid.innerHTML = '';
  
  Object.keys(config.accounts).forEach(platform => {
    const platformSection = document.createElement('div');
    platformSection.className = 'platform-section';
    
    const headerRow = document.createElement('div');
    headerRow.className = 'platform-header';
    
    const header = document.createElement('h3');
    header.textContent = platform.toUpperCase();
    headerRow.appendChild(header);
    
    const platformActions = document.createElement('div');
    platformActions.className = 'platform-actions';
    
    const addAccountBtn = document.createElement('button');
    addAccountBtn.className = 'icon-btn';
    addAccountBtn.innerHTML = '+';
    addAccountBtn.title = 'Add account';
    addAccountBtn.onclick = (e) => {
      e.stopPropagation();
      showAddAccountModal(platform);
    };
    
    const removePlatformBtn = document.createElement('button');
    removePlatformBtn.className = 'icon-btn danger';
    removePlatformBtn.innerHTML = '×';
    removePlatformBtn.title = 'Remove platform';
    removePlatformBtn.onclick = (e) => {
      e.stopPropagation();
      showRemovePlatformModal(platform);
    };
    
    platformActions.appendChild(addAccountBtn);
    platformActions.appendChild(removePlatformBtn);
    headerRow.appendChild(platformActions);
    platformSection.appendChild(headerRow);

    config.accounts[platform].forEach((account, index) => {
      const accountRow = document.createElement('div');
      accountRow.className = 'account-row';
      
      const button = document.createElement('button');
      button.className = 'account-btn';
      button.textContent = account.name;
      button.onclick = (e) => switchAccount(platform, index, e);
      
      const removeBtn = document.createElement('button');
      removeBtn.className = 'remove-account-btn';
      removeBtn.innerHTML = '×';
      removeBtn.title = 'Remove account';
      removeBtn.onclick = (e) => {
        e.stopPropagation();
        showRemoveAccountModal(platform, index, account.name);
      };
      
      accountRow.appendChild(button);
      accountRow.appendChild(removeBtn);
      platformSection.appendChild(accountRow);
    });

    grid.appendChild(platformSection);
  });
}

function switchAccount(platform, accountIndex, e) {
  currentPlatform = platform;
  currentAccount = accountIndex;
  
  document.querySelectorAll('.account-btn').forEach(btn => 
    btn.classList.remove('active')
  );
  
  e.target.classList.add('active');
  
  window.electronAPI.switchView(platform, accountIndex);
}

function setupAddPlatformButton() {
  document.getElementById('addPlatformBtn').onclick = showAddPlatformModal;
}

function showModal(title, bodyHTML, confirmText, onConfirm) {
  const modal = document.getElementById('modal');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');
  const modalConfirm = document.getElementById('modalConfirm');
  const modalCancel = document.getElementById('modalCancel');
  
  modalTitle.textContent = title;
  modalBody.innerHTML = bodyHTML;
  modalConfirm.textContent = confirmText;
  
  modal.classList.remove('hidden');
  
  const firstInput = modalBody.querySelector('input');
  if (firstInput) firstInput.focus();
  
  modalConfirm.onclick = async () => {
    await onConfirm();
    hideModal();
  };
  
  modalCancel.onclick = hideModal;
  
  modal.onclick = (e) => {
    if (e.target === modal) hideModal();
  };
}

function hideModal() {
  document.getElementById('modal').classList.add('hidden');
}

function showAddPlatformModal() {
  showModal(
    'Add Platform',
    `<input type="text" id="platformNameInput" placeholder="Platform name (e.g., tiktok)" class="modal-input">`,
    'Add',
    async () => {
      const name = document.getElementById('platformNameInput').value;
      if (name) {
        const result = await window.electronAPI.addPlatform(name);
        if (result.success) {
          config = result.config;
          renderAccountGrid();
        } else {
          alert(result.error);
        }
      }
    }
  );
}

function showRemovePlatformModal(platform) {
  showModal(
    'Remove Platform',
    `<p>Are you sure you want to remove <strong>${platform.toUpperCase()}</strong> and all its accounts?</p>`,
    'Remove',
    async () => {
      const result = await window.electronAPI.removePlatform(platform);
      if (result.success) {
        config = result.config;
        renderAccountGrid();
      } else {
        alert(result.error);
      }
    }
  );
}

function showAddAccountModal(platform) {
  showModal(
    `Add Account to ${platform.toUpperCase()}`,
    `
      <input type="text" id="accountNameInput" placeholder="Account name" class="modal-input">
      <input type="text" id="accountUrlInput" placeholder="URL (e.g., instagram.com/username)" class="modal-input">
    `,
    'Add',
    async () => {
      const name = document.getElementById('accountNameInput').value;
      const url = document.getElementById('accountUrlInput').value;
      if (name && url) {
        const result = await window.electronAPI.addAccount(platform, name, url);
        if (result.success) {
          config = result.config;
          renderAccountGrid();
        } else {
          alert(result.error);
        }
      }
    }
  );
}

function showRemoveAccountModal(platform, index, accountName) {
  showModal(
    'Remove Account',
    `<p>Are you sure you want to remove <strong>${accountName}</strong> from ${platform.toUpperCase()}?</p>`,
    'Remove',
    async () => {
      const result = await window.electronAPI.removeAccount(platform, index);
      if (result.success) {
        config = result.config;
        renderAccountGrid();
      } else {
        alert(result.error);
      }
    }
  );
}

function setupAIAssistant() {
  const generateBtn = document.getElementById('generateBtn');
  const contextInput = document.getElementById('aiContext');
  const responseDiv = document.getElementById('aiResponse');

  generateBtn.onclick = async () => {
    const context = contextInput.value;
    if (!context) return;

    generateBtn.disabled = true;
    generateBtn.textContent = 'Generating...';

    const response = await window.electronAPI.generateResponse(context);
    
    responseDiv.innerHTML = `
      <p><strong>Suggested Response:</strong></p>
      <p>${response}</p>
      <button onclick="copyToClipboard('${response.replace(/'/g, "\\'")}')">Copy</button>
    `;

    generateBtn.disabled = false;
    generateBtn.textContent = 'Generate Response';
  };
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text);
}

init();
