const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  loadSettings: () => ipcRenderer.invoke('settings:load'),
  saveSettings: (s) => ipcRenderer.invoke('settings:save', s),
  search: (params) => ipcRenderer.invoke('apify:search', params),
  analyse: (params) => ipcRenderer.invoke('claude:analyse', params),
  openUrl: (url) => ipcRenderer.invoke('open:url', url),
  sendToMockup: (ideas) => ipcRenderer.invoke('mockup:send', ideas),
  expandSuggestions: (params) => ipcRenderer.invoke('suggestions:expand', params),
  personalisePrompt: (params) => ipcRenderer.invoke('prompts:personalise', params),
  loadPrompts: () => ipcRenderer.invoke('prompts:load'),
  savePrompt: (idea) => ipcRenderer.invoke('prompts:save', idea),
  deletePrompt: (id) => ipcRenderer.invoke('prompts:delete', id),
})
