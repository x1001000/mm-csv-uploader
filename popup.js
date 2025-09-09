// Popup script for the Chrome extension
document.addEventListener('DOMContentLoaded', function() {
  const statusElement = document.getElementById('status');
  
  // Check if we're on a MacroMicro page
  chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
    const currentTab = tabs[0];
    const url = currentTab.url;
    
    if (url && url.includes('macromicro.me')) {
      if (url.includes('/toolbox/chart-builder/')) {
        statusElement.className = 'status active';
        statusElement.textContent = '✅ 已在 MacroMicro 圖表工具頁面';
      } else {
        statusElement.className = 'status';
        statusElement.style.backgroundColor = '#fff3cd';
        statusElement.style.color = '#856404';
        statusElement.style.borderColor = '#ffeaa7';
        statusElement.textContent = '⚠️ 請前往圖表工具頁面使用';
      }
    } else {
      statusElement.className = 'status inactive';
      statusElement.textContent = '❌ 請前往 MacroMicro 網站';
    }
  });
  
  // Add click handler for external links
  document.querySelectorAll('a[target="_blank"]').forEach(link => {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      chrome.tabs.create({url: this.href});
    });
  });
});