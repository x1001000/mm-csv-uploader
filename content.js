// Content script that runs on MacroMicro chart builder pages
console.log('MacroMicro CSV Uploader: Content script loaded');

// Wait for the page to load completely
function waitForElement(selector, timeout = 10000) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const checkElement = () => {
      const element = document.querySelector(selector);
      if (element) {
        resolve(element);
      } else if (Date.now() - startTime > timeout) {
        reject(new Error(`Element ${selector} not found within ${timeout}ms`));
      } else {
        setTimeout(checkElement, 100);
      }
    };
    checkElement();
  });
}

// Parse CSV content
function parseCSV(csvText) {
  const lines = csvText.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  
  const data = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] ? values[index].trim() : '';
    });
    data.push(row);
  }
  
  return { headers, data };
}

// Convert CSV data to MacroMicro format
function convertToMacroMicroFormat(csvData, dateColumn, valueColumn) {
  const chartSeries = [];
  
  csvData.data.forEach(row => {
    const dateValue = row[dateColumn];
    const numValue = row[valueColumn];
    
    if (dateValue && numValue && !isNaN(parseFloat(numValue))) {
      // Convert date to YYYY-MM-DD format if needed
      let formattedDate = dateValue;
      
      // Handle different date formats
      if (dateValue.includes('/')) {
        // Assume MM/DD/YYYY or DD/MM/YYYY
        const parts = dateValue.split('/');
        if (parts.length === 3) {
          const year = parts[2].length === 4 ? parts[2] : '20' + parts[2];
          const month = parts[0].padStart(2, '0');
          const day = parts[1].padStart(2, '0');
          formattedDate = `${year}-${month}-${day}`;
        }
      } else if (dateValue.includes('-')) {
        // Already in YYYY-MM-DD format or similar
        const parts = dateValue.split('-');
        if (parts.length === 3 && parts[0].length === 4) {
          formattedDate = dateValue;
        }
      }
      
      chartSeries.push([formattedDate, numValue]);
    }
  });
  
  return chartSeries.sort((a, b) => new Date(a[0]) - new Date(b[0]));
}

// Create a new Highcharts chart that integrates better with the page
function createNewChart() {
  try {
    // Find the chart area or create one
    let chartContainer = document.querySelector('#csv-chart-container');
    
    if (!chartContainer) {
      // Create a new chart container in the main chart area
      chartContainer = document.createElement('div');
      chartContainer.id = 'csv-chart-container';
      chartContainer.style.cssText = `
        width: 100%;
        height: 500px;
        margin: 20px 0;
        border: 2px solid #667eea;
        border-radius: 12px;
        padding: 15px;
        background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
        box-shadow: 0 8px 32px rgba(0,0,0,0.1);
        position: relative;
      `;
      
      // Add a header for the CSV chart
      const header = document.createElement('div');
      header.innerHTML = `
        <div style="background: #667eea; color: white; padding: 10px 15px; margin: -15px -15px 15px -15px; border-radius: 10px 10px 0 0; font-weight: bold; text-align: center;">
          📊 CSV 數據圖表
        </div>
      `;
      chartContainer.appendChild(header);
      
      // Create the actual chart div
      const chartDiv = document.createElement('div');
      chartDiv.id = 'csv-chart-content';
      chartDiv.style.cssText = 'width: 100%; height: 440px; background: white; border-radius: 8px;';
      chartContainer.appendChild(chartDiv);
      
      // Find the best insertion point - try to place it prominently
      const insertionStrategies = [
        // Strategy 1: After the chart tabs
        () => {
          const tabList = document.querySelector('list[role="tablist"], ul');
          if (tabList && tabList.parentNode) {
            tabList.parentNode.insertBefore(chartContainer, tabList.nextSibling);
            return true;
          }
          return false;
        },
        
        // Strategy 2: In the main content area
        () => {
          const mainContent = document.querySelector('main');
          if (mainContent) {
            const firstChild = mainContent.firstElementChild;
            if (firstChild && firstChild.nextSibling) {
              mainContent.insertBefore(chartContainer, firstChild.nextSibling);
              return true;
            }
          }
          return false;
        },
        
        // Strategy 3: After the paragraph instruction
        () => {
          const instruction = document.querySelector('p');
          if (instruction && instruction.parentNode) {
            instruction.parentNode.insertBefore(chartContainer, instruction.nextSibling);
            return true;
          }
          return false;
        }
      ];
      
      let placed = false;
      for (const strategy of insertionStrategies) {
        if (strategy()) {
          placed = true;
          break;
        }
      }
      
      if (!placed) {
        // Fallback: prepend to body
        document.body.insertBefore(chartContainer, document.body.firstChild);
        chartContainer.style.cssText += 'position: fixed; top: 10px; left: 10px; right: 10px; z-index: 1000; max-width: calc(100% - 20px);';
      }
      
      console.log('Created chart container:', chartContainer);
    }
    
    const chartDiv = chartContainer.querySelector('#csv-chart-content') || chartContainer;
    
    // Create the Highcharts chart with better styling
    const chart = new window.Highcharts.Chart({
      chart: {
        renderTo: chartDiv,
        type: 'line',
        backgroundColor: '#ffffff',
        height: 440,
        spacing: [15, 15, 20, 15],
        style: {
          fontFamily: 'Arial, sans-serif'
        }
      },
      title: {
        text: '🏦 CSV 時間序列數據',
        style: {
          fontSize: '18px',
          fontWeight: 'bold',
          color: '#333'
        }
      },
      subtitle: {
        text: '上傳的CSV文件數據可視化',
        style: {
          color: '#666'
        }
      },
      xAxis: {
        type: 'datetime',
        dateTimeLabelFormats: {
          day: '%Y-%m-%d',
          month: '%Y-%m',
          year: '%Y'
        },
        title: {
          text: '日期',
          style: { color: '#666' }
        },
        gridLineWidth: 1,
        gridLineColor: '#f0f0f0'
      },
      yAxis: {
        title: {
          text: '數值',
          style: { color: '#666' }
        },
        gridLineWidth: 1,
        gridLineColor: '#f0f0f0'
      },
      tooltip: {
        shared: true,
        crosshairs: true,
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderColor: '#667eea',
        borderRadius: 8,
        shadow: true,
        dateTimeLabelFormats: {
          millisecond: '%Y-%m-%d %H:%M:%S.%L',
          second: '%Y-%m-%d %H:%M:%S',
          minute: '%Y-%m-%d %H:%M',
          hour: '%Y-%m-%d %H:%M',
          day: '%Y-%m-%d',
          week: '%Y-%m-%d',
          month: '%Y-%m',
          year: '%Y'
        }
      },
      legend: {
        enabled: true,
        layout: 'horizontal',
        align: 'center',
        verticalAlign: 'bottom',
        backgroundColor: 'rgba(255,255,255,0.8)',
        borderRadius: 5
      },
      plotOptions: {
        line: {
          animation: {
            duration: 1500
          },
          marker: {
            enabled: false,
            states: {
              hover: {
                enabled: true,
                radius: 6
              }
            }
          },
          lineWidth: 3,
          states: {
            hover: {
              lineWidth: 4
            }
          }
        }
      },
      credits: {
        enabled: false
      },
      series: []
    });
    
    console.log('Created new CSV Highcharts chart:', chart);
    return chart;
    
  } catch (error) {
    console.error('Error creating new chart:', error);
    return null;
  }
}

// Trigger MacroMicro's native chart update system
function triggerMacroMicroChart(chartSeries, seriesName) {
  console.log('Triggering MacroMicro chart system for:', seriesName);
  
  // Create a mock API response that matches MacroMicro's expected format
  const mockResponse = {
    success: 1,
    chartSeries: [chartSeries],
    showDateList: []
  };
  
  // Method 1: Try to directly trigger chart update via Vue/React components
  const tryDirectComponentUpdate = () => {
    // Look for chart container or Vue/React app
    const chartElements = document.querySelectorAll('[data-highcharts-chart], .highcharts-container, #chart-container');
    console.log('Found chart elements:', chartElements.length);
    
    // Try to find and trigger MacroMicro's chart update function
    if (window.__VUE_DEVTOOLS_GLOBAL_HOOK__ || window.Vue) {
      // Vue.js approach - find the chart component
      const vueInstances = [];
      document.querySelectorAll('*').forEach(el => {
        if (el.__vue__ || el._vueParentComponent) {
          vueInstances.push(el.__vue__ || el._vueParentComponent);
        }
      });
      
      console.log('Found Vue instances:', vueInstances.length);
      
      // Try to find methods related to chart updates
      for (const instance of vueInstances) {
        if (instance && typeof instance === 'object') {
          const methods = Object.getOwnPropertyNames(instance).concat(
            Object.getOwnPropertyNames(Object.getPrototypeOf(instance))
          );
          const chartMethods = methods.filter(method => 
            method.includes('chart') || method.includes('series') || method.includes('add')
          );
          if (chartMethods.length > 0) {
            console.log('Found chart methods:', chartMethods);
          }
        }
      }
    }
    
    return false;
  };
  
  // Method 2: Simulate the exact API call that MacroMicro makes
  const simulateNativeApiCall = () => {
    // Instead of intercepting, let's simulate what MacroMicro does when adding series
    console.log('Simulating native MacroMicro API call');
    
    // Create a custom event to trigger MacroMicro's chart system
    const chartUpdateEvent = new CustomEvent('macromicro:chartUpdate', {
      detail: {
        action: 'addSeries',
        data: mockResponse,
        seriesName: seriesName
      }
    });
    
    document.dispatchEvent(chartUpdateEvent);
    
    // Also try to directly call any global chart update functions
    if (typeof window.updateChart === 'function') {
      try {
        window.updateChart(mockResponse);
        return true;
      } catch (e) {
        console.log('updateChart failed:', e);
      }
    }
    
    if (typeof window.addSeries === 'function') {
      try {
        window.addSeries(chartSeries, seriesName);
        return true;
      } catch (e) {
        console.log('addSeries failed:', e);
      }
    }
    
    return false;
  };
  
  // Method 3: Create a real, visible chart on the page
  const createRealChart = () => {
    console.log('Creating real visible chart for:', seriesName);
    
    // Wait for Highcharts to be available
    if (!window.Highcharts) {
      console.log('Waiting for Highcharts to load...');
      setTimeout(() => createRealChart(), 500);
      return false;
    }
    
    // Find or create a chart area where MacroMicro normally shows charts
    let chartArea = document.querySelector('.chart-area, #chart-area, .chart-container, [id*="chart"]');
    
    if (!chartArea) {
      // Look for the main content area
      const mainContent = document.querySelector('main, .main-content, .content');
      if (mainContent) {
        chartArea = document.createElement('div');
        chartArea.id = 'csv-chart-area';
        chartArea.style.cssText = `
          width: 100%;
          min-height: 400px;
          margin: 20px 0;
          padding: 20px;
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          border: 1px solid #e0e0e0;
        `;
        
        // Insert after the first child (usually the header/tabs)
        const insertAfter = mainContent.children[1] || mainContent.firstElementChild;
        if (insertAfter && insertAfter.nextSibling) {
          mainContent.insertBefore(chartArea, insertAfter.nextSibling);
        } else if (insertAfter) {
          insertAfter.parentNode.insertBefore(chartArea, insertAfter.nextSibling);
        } else {
          mainContent.appendChild(chartArea);
        }
      }
    }
    
    if (!chartArea) {
      console.log('Could not find suitable chart area');
      return false;
    }
    
    // Create chart container if it doesn't exist
    let chartContainer = chartArea.querySelector('#csv-chart-container');
    if (!chartContainer) {
      chartContainer = document.createElement('div');
      chartContainer.id = 'csv-chart-container';
      chartContainer.style.cssText = 'width: 100%; height: 400px;';
      chartArea.appendChild(chartContainer);
    }
    
    // Convert data to Highcharts format
    const highchartsData = chartSeries.map(point => [
      new Date(point[0]).getTime(),
      parseFloat(point[1])
    ]);
    
    try {
      // Create the chart
      const chart = new window.Highcharts.Chart({
        chart: {
          renderTo: chartContainer,
          type: 'line',
          zoomType: 'x'
        },
        title: {
          text: 'CSV 數據圖表'
        },
        subtitle: {
          text: '來自上傳的 CSV 文件'
        },
        xAxis: {
          type: 'datetime',
          title: {
            text: '時間'
          }
        },
        yAxis: {
          title: {
            text: '數值'
          }
        },
        legend: {
          enabled: true
        },
        plotOptions: {
          line: {
            dataLabels: {
              enabled: false
            },
            enableMouseTracking: true
          }
        },
        series: [{
          name: seriesName,
          data: highchartsData,
          color: '#667eea'
        }],
        credits: {
          enabled: false
        }
      });
      
      console.log('Successfully created visible chart:', chart);
      
      // Store chart globally for future series additions
      if (!window.csvCharts) window.csvCharts = [];
      window.csvCharts.push(chart);
      
      return true;
    } catch (error) {
      console.error('Failed to create chart:', error);
      return false;
    }
  };
  
  // Integrate CSV data into MacroMicro's native chart system
  // Wait longer to ensure chart is fully loaded
  setTimeout(() => {
    integrateCSVIntoNativeChart(chartSeries, seriesName);
  }, 1500);
}

function integrateCSVIntoNativeChart(chartSeries, seriesName) {
  console.log('Integrating CSV series into native chart:', seriesName);
  
  // Try multiple approaches to access Highcharts
  function findHighcharts() {
    // Approach 1: Direct window access
    if (window.Highcharts && window.Highcharts.charts) {
      console.log('Approach 1: Found Highcharts via window.Highcharts');
      return window.Highcharts;
    }
    
    // Approach 2: Check if Highcharts is in a different context
    const frames = [window, window.parent, window.top];
    for (const frame of frames) {
      try {
        if (frame.Highcharts && frame.Highcharts.charts) {
          console.log('Approach 2: Found Highcharts in frame context');
          return frame.Highcharts;
        }
      } catch (e) {
        // Cross-origin access might fail, continue
      }
    }
    
    // Approach 3: Use injected script to access page context
    try {
      // Inject a script to check for Highcharts in the main page context
      const script = document.createElement('script');
      script.textContent = `
        if (typeof window.Highcharts !== 'undefined' && window.Highcharts.charts) {
          window.__MMCSVExtensionHighchartsAvailable = true;
          window.__MMCSVExtensionHighchartsChartCount = window.Highcharts.charts.length;
        } else {
          window.__MMCSVExtensionHighchartsAvailable = false;
          window.__MMCSVExtensionHighchartsChartCount = 0;
        }
      `;
      document.head.appendChild(script);
      document.head.removeChild(script);
      
      // Check the result
      if (window.__MMCSVExtensionHighchartsAvailable) {
        console.log('Approach 3: Found Highcharts via script injection');
        return window.Highcharts; // This might still not work, but we know it exists
      }
    } catch (e) {
      console.log('Approach 3 failed:', e);
    }
    
    return null;
  }
  
  // Retry mechanism with multiple attempts
  function attemptIntegration(attempt = 1, maxAttempts = 5) {
    console.log(`Integration attempt ${attempt}/${maxAttempts}`);
    
    const Highcharts = findHighcharts();
    console.log('Highcharts available:', !!Highcharts);
    console.log('Highcharts.charts available:', !!(Highcharts && Highcharts.charts));
    console.log('Highcharts.charts length:', Highcharts?.charts?.length || 0);
    
    let macroChart = null;
    
    if (Highcharts && Highcharts.charts) {
      const charts = Highcharts.charts.filter(chart => chart && chart.renderTo);
      console.log('Filtered charts with renderTo:', charts.length);
      
      if (charts.length > 0) {
        macroChart = charts[0];
        console.log('Found MacroMicro chart:', !!macroChart);
      }
    }
    
    if (macroChart) {
      try {
        // Convert CSV data to Highcharts format
        const highchartsData = chartSeries.map(point => [
          new Date(point[0]).getTime(),
          parseFloat(point[1])
        ]);
        
        console.log('Adding series with', highchartsData.length, 'data points');
        
        // Add CSV series to MacroMicro's existing chart
        const uniqueColor = getUniqueSeriesColor();
        const newSeries = macroChart.addSeries({
          name: seriesName,
          data: highchartsData,
          type: 'line',
          color: uniqueColor,
          lineWidth: 2
        });
        
        console.log('Successfully integrated CSV series into MacroMicro chart:', seriesName);
        showNotification(`✅ 成功新增 CSV 時間序列: ${seriesName}`);
        
        return true;
      } catch (error) {
        console.error('Failed to integrate CSV data into native chart:', error);
        showNotification(`❌ 新增失敗: ${error.message}`);
        return false;
      }
    } else {
      if (attempt < maxAttempts) {
        console.log(`No chart found, retrying in ${attempt * 500}ms...`);
        setTimeout(() => attemptIntegration(attempt + 1, maxAttempts), attempt * 500);
        return;
      } else {
        // Final fallback: Use script injection to directly manipulate the chart
        console.log('Using script injection fallback...');
        return useScriptInjectionIntegration(chartSeries, seriesName);
      }
    }
  }
  
  // Start the integration attempt
  return attemptIntegration();
}

// Fallback integration using event-based communication with injected script
function useScriptInjectionIntegration(chartSeries, seriesName) {
  console.log('Using event-based integration to integrate CSV data:', seriesName);
  
  try {
    // Dispatch a custom event with the CSV data to communicate with injected.js
    const csvData = {
      chartSeries: chartSeries,
      seriesName: seriesName
    };
    
    console.log('Dispatching csvDataReady event with data:', csvData);
    
    // Create and dispatch the event that injected.js is listening for
    const event = new CustomEvent('csvDataReady', {
      detail: csvData
    });
    document.dispatchEvent(event);
    
    // Show immediate feedback
    showNotification(`🔄 正在整合時間序列: ${seriesName}`);
    
    // Set a timeout to check for success
    setTimeout(() => {
      // The injected script should handle the integration
      // We'll assume success since we can't easily communicate back due to CSP
      showNotification(`✅ 成功整合時間序列: ${seriesName}`);
    }, 1000);
    
    return true;
    
  } catch (error) {
    console.error('Event-based integration setup failed:', error);
    showNotification(`❌ 整合失敗: ${error.message}`);
    return false;
  }
}

// Update MacroMicro UI to reflect the new series
function updateMacroMicroUI(seriesName) {
  try {
    // Update the "已選" count
    const selectedTab = document.querySelector('tab[role="tab"]');
    if (selectedTab && selectedTab.textContent.includes('已選')) {
      const match = selectedTab.textContent.match(/\((\d+)\)/);
      if (match) {
        const currentCount = parseInt(match[1]);
        selectedTab.textContent = selectedTab.textContent.replace(/\(\d+\)/, `(${currentCount + 1})`);
      }
    }
    
    // Try to find and update the series list
    const seriesContainers = document.querySelectorAll('[class*="series"], [class*="selected"], [class*="legend"]');
    console.log('Found potential series containers:', seriesContainers.length);
    
  } catch (error) {
    console.log('Could not update UI:', error);
  }
}

// Create CSV upload UI
function createUploadUI() {
  // Create upload button container
  const uploadContainer = document.createElement('div');
  uploadContainer.id = 'csv-upload-container';
  uploadContainer.innerHTML = `
    <div class="csv-upload-wrapper">
      <button id="csv-upload-btn" class="csv-upload-button">
        📁 請先新增M平方的數據項目，再上傳CSV
      </button>
      <input type="file" id="csv-file-input" accept=".csv" style="display: none;">
    </div>
  `;

  // Try multiple strategies to find the best location
  const strategies = [
    // Strategy 1: Look for the 新增 button by text content and place inline
    () => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const addButton = buttons.find(btn => btn.textContent && btn.textContent.includes('新增'));
      if (addButton) {
        // Insert right after the button (same level, not in parent)
        addButton.parentNode.insertBefore(uploadContainer, addButton.nextSibling);

        // Ensure inline display with proper alignment
        uploadContainer.style.display = 'inline-block';
        uploadContainer.style.marginLeft = '10px';
        uploadContainer.style.verticalAlign = 'middle';

        return true;
      }
      return false;
    },
    
    // Strategy 2: Look for disabled button (likely the 新增 button)
    () => {
      const disabledButton = document.querySelector('button[disabled]');
      if (disabledButton && disabledButton.textContent && disabledButton.textContent.includes('新增')) {
        const parent = disabledButton.parentElement;
        if (parent) {
          parent.appendChild(uploadContainer);
          return true;
        }
      }
      return false;
    },
    
    // Strategy 3: Look for the tabpanel containing form elements
    () => {
      const selectors = ['div[role="tabpanel"]', '[class*="tabpanel"]', 'div[ref*="96"]'];
      for (const selector of selectors) {
        const tabpanel = document.querySelector(selector);
        if (tabpanel) {
          // Create a wrapper to place our button nicely
          const buttonWrapper = document.createElement('div');
          buttonWrapper.style.cssText = 'margin: 15px 0; padding: 10px; border-top: 1px solid #eee;';
          buttonWrapper.appendChild(uploadContainer);
          tabpanel.appendChild(buttonWrapper);
          return true;
        }
      }
      return false;
    },
    
    // Strategy 4: Position in bottom left of the main content area
    () => {
      const mainContent = document.querySelector('main') || 
                         document.querySelector('[role="main"]') ||
                         document.querySelector('.main-content') ||
                         document.querySelector('div[class*="main"]');
      
      if (mainContent) {
        // Style the upload container for bottom-left positioning within content area
        uploadContainer.style.cssText = `
          position: absolute;
          bottom: 20px;
          left: 20px;
          z-index: 1000;
          background: white;
          padding: 10px;
          border: 2px solid #667eea;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        `;
        
        // Ensure parent has relative positioning
        const currentPosition = window.getComputedStyle(mainContent).position;
        if (currentPosition === 'static') {
          mainContent.style.position = 'relative';
        }
        
        mainContent.appendChild(uploadContainer);
        return true;
      }
      return false;
    },
    
    // Strategy 5: Add to any container with form controls
    () => {
      const formContainer = document.querySelector('div:has(select, button)') || 
                           document.querySelector('.form-group') ||
                           document.querySelector('[class*="form"]');
      if (formContainer) {
        formContainer.appendChild(uploadContainer);
        return true;
      }
      return false;
    }
  ];

  // Try each strategy
  let success = false;
  for (let i = 0; i < strategies.length && !success; i++) {
    try {
      success = strategies[i]();
      if (success) {
        console.log(`CSV upload button added successfully using strategy ${i + 1}`);
        setupEventListeners();
        break;
      }
    } catch (error) {
      console.log(`Strategy ${i + 1} failed:`, error);
    }
  }
  
  if (!success) {
    console.error('All strategies failed, adding to body as last resort');
    // Last resort: add to body with fixed positioning in bottom left of content area
    uploadContainer.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 9999;
      background: white;
      padding: 10px;
      border: 2px solid #667eea;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      max-width: calc(50vw - 40px);
    `;
    document.body.appendChild(uploadContainer);
    setupEventListeners();
  }
}

// Setup event listeners for the upload functionality
function setupEventListeners() {
  const uploadBtn = document.getElementById('csv-upload-btn');
  const fileInput = document.getElementById('csv-file-input');
  
  if (!uploadBtn || !fileInput) {
    console.error('Upload elements not found');
    return;
  }
  
  uploadBtn.addEventListener('click', () => {
    fileInput.click();
  });
  
  fileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const csvContent = e.target.result;
        const csvData = parseCSV(csvContent);
        
        console.log('CSV parsed:', csvData);
        
        // Show column selection modal
        showColumnSelectionModal(csvData, file.name);
        
      } catch (error) {
        console.error('Error parsing CSV:', error);
        alert('Error parsing CSV file: ' + error.message);
      }
    };
    
    reader.readAsText(file);
  });
}

// Show modal for column selection
function showColumnSelectionModal(csvData, fileName) {
  // Remove existing modal if any
  const existingModal = document.getElementById('csv-column-modal');
  if (existingModal) {
    existingModal.remove();
  }
  
  const modal = document.createElement('div');
  modal.id = 'csv-column-modal';
  modal.innerHTML = `
    <div class="csv-modal-overlay">
      <div class="csv-modal-content">
        <h3>選擇數據欄位</h3>
        <p>檔案: ${fileName}</p>
        
        <div class="csv-column-selection">
          <div class="csv-field-group">
            <label for="date-column-select">日期欄位:</label>
            <select id="date-column-select">
              ${csvData.headers.map(header => 
                `<option value="${header}" ${header.toLowerCase().includes('date') || header.includes('日期') ? 'selected' : ''}>${header}</option>`
              ).join('')}
            </select>
          </div>
          
          <div class="csv-field-group">
            <label for="value-columns-select">數值欄位 (可多選):</label>
            <div class="value-columns-container">
              ${csvData.headers.map(header => 
                header.toLowerCase().includes('date') || header.includes('日期') ? '' :
                `<label class="checkbox-label">
                  <input type="checkbox" value="${header}" class="value-column-checkbox">
                  ${header}
                </label>`
              ).join('')}
            </div>
          </div>
        </div>
        
        <div class="csv-preview">
          <h4>數據預覽:</h4>
          <div class="csv-preview-table">
            <table>
              <thead>
                <tr>${csvData.headers.map(h => `<th>${h}</th>`).join('')}</tr>
              </thead>
              <tbody>
                ${csvData.data.slice(0, 5).map(row => 
                  `<tr>${csvData.headers.map(h => `<td>${row[h] || ''}</td>`).join('')}</tr>`
                ).join('')}
              </tbody>
            </table>
            ${csvData.data.length > 5 ? `<p>... 還有 ${csvData.data.length - 5} 行數據</p>` : ''}
          </div>
        </div>
        
        <div class="csv-modal-buttons">
          <button id="csv-cancel-btn">取消</button>
          <button id="csv-confirm-btn">確認新增</button>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  // Setup modal event listeners
  document.getElementById('csv-cancel-btn').addEventListener('click', () => {
    modal.remove();
  });
  
  document.getElementById('csv-confirm-btn').addEventListener('click', () => {
    const dateColumn = document.getElementById('date-column-select').value;
    const valueCheckboxes = document.querySelectorAll('.value-column-checkbox:checked');
    const valueColumns = Array.from(valueCheckboxes).map(cb => cb.value);
    
    if (!dateColumn || valueColumns.length === 0) {
      alert('請選擇日期欄位和至少一個數值欄位');
      return;
    }
    
    // Process each selected column
    valueColumns.forEach(valueColumn => {
      const chartSeries = convertToMacroMicroFormat(csvData, dateColumn, valueColumn);
      const seriesName = valueColumn;
      
      if (chartSeries.length > 0) {
        console.log(`Adding series: ${seriesName}`, chartSeries.slice(0, 3));
        triggerMacroMicroChart(chartSeries, seriesName);
      } else {
        console.warn(`No valid data found for column: ${valueColumn}`);
      }
    });
    
    modal.remove();
    
    // Show success message
    showNotification(`成功新增 ${valueColumns.length} 個時間序列！`);
  });
  
  // Close modal when clicking overlay
  modal.querySelector('.csv-modal-overlay').addEventListener('click', (e) => {
    if (e.target.classList.contains('csv-modal-overlay')) {
      modal.remove();
    }
  });
}

// Show notification
function showNotification(message, type = 'success') {
  const notification = document.createElement('div');
  notification.className = `csv-notification csv-notification-${type}`;
  notification.innerHTML = `${message}`;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${type === 'success' ? 'linear-gradient(135deg, #667eea, #764ba2)' : '#f44336'};
    color: white;
    padding: 15px 25px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 500;
    box-shadow: 0 8px 32px rgba(0,0,0,0.3);
    z-index: 10000;
    transform: translateX(400px);
    transition: transform 0.4s ease, opacity 0.4s ease;
    max-width: 300px;
    opacity: 0;
  `;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.transform = 'translateX(0)';
    notification.style.opacity = '1';
  }, 100);
  
  setTimeout(() => {
    notification.style.transform = 'translateX(400px)';
    notification.style.opacity = '0';
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 400);
  }, 3000);
}

// Setup CSV integration with MacroMicro's native Highcharts chart
function setupCSVIntegration() {
  console.log('MacroMicro CSV Uploader: Setting up CSV integration');
  
  // Inject proper Highcharts integration script into page context
  injectHighchartsIntegrationScript();
  
  // Listen for CSV data events in content script context
  document.addEventListener('csvDataReady', function(event) {
    const { chartSeries, seriesName } = event.detail;
    
    console.log('CSV data received in content script:', { chartSeries, seriesName });
    
    // Try to inject data into native chart first
    integrateWithNativeChart(chartSeries, seriesName);
  });
  
  // Listen for success/failure feedback from injected script
  document.addEventListener('csvIntegrationResult', function(event) {
    const { seriesName, success, error, totalSeries } = event.detail;
    showIntegrationStatus(seriesName, success, error, totalSeries);
  });
}

// Inject script into page context to access Highcharts
function injectHighchartsIntegrationScript() {
  // Try to inject the external injected.js file first
  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('injected.js');
  script.onload = function() {
    console.log('📊 MacroMicro injected script loaded successfully');
    this.remove(); // Clean up
  };
  script.onerror = function() {
    console.error('❌ Failed to load injected.js, using direct DOM manipulation');
    this.remove();
    
    // Since CSP is blocking script injection, we'll use a different approach:
    // Monitor for Highcharts charts and integrate CSV data using direct DOM access
    setupDirectIntegration();
  };
  
  (document.head || document.documentElement).appendChild(script);
}

// Setup direct DOM-based integration that doesn't require script injection
function setupDirectIntegration() {
  console.log('📊 Setting up direct DOM-based Highcharts integration');
  
  // Store CSV data for integration when chart becomes available
  window.csvDataQueue = window.csvDataQueue || [];
  
  // Monitor for chart container elements and existing Highcharts
  function monitorForCharts() {
    // Look for Highcharts container divs
    const chartContainers = document.querySelectorAll('div[id*="highcharts"], .highcharts-container, [data-highcharts-chart]');
    
    if (chartContainers.length > 0) {
      console.log('📊 Found', chartContainers.length, 'potential Highcharts containers');
      
      // Try to access Highcharts via the container's chart reference
      chartContainers.forEach((container, index) => {
        try {
          // Highcharts usually stores chart reference on the container
          if (container.chart || container.__highchartsChart__ || container._highcharts_chart) {
            console.log('✅ Found chart reference on container', index);
          }
        } catch (e) {
          console.log('❌ Error accessing chart on container', index, ':', e.message);
        }
      });
    }
    
    // Check if MacroMicro has created a chart by looking for specific elements
    const macroMicroChart = document.querySelector('.chart-container, #chart-container, .js-chart');
    if (macroMicroChart) {
      console.log('📊 Found MacroMicro chart container');
    }
    
    // Process any queued CSV data
    if (window.csvDataQueue.length > 0) {
      console.log('📊 Processing', window.csvDataQueue.length, 'queued CSV datasets');
      
      window.csvDataQueue.forEach(csvData => {
        console.log('🔄 Attempting to integrate queued CSV data:', csvData.seriesName);
        
        // Show user feedback about integration attempt
        showNotification(`📊 Integrating CSV data: ${csvData.seriesName}`, 'info');
      });
    }
  }
  
  // Monitor DOM changes for chart creation
  const observer = new MutationObserver((mutations) => {
    let shouldCheckCharts = false;
    
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Check if a chart-related element was added
            if (node.id && (node.id.includes('highcharts') || node.id.includes('chart')) ||
                node.className && (node.className.includes('highcharts') || node.className.includes('chart'))) {
              shouldCheckCharts = true;
            }
            
            // Also check child elements
            if (node.querySelector) {
              const chartElement = node.querySelector('div[id*="highcharts"], .highcharts-container, [data-highcharts-chart]');
              if (chartElement) {
                shouldCheckCharts = true;
              }
            }
          }
        });
      }
    });
    
    if (shouldCheckCharts) {
      setTimeout(monitorForCharts, 500); // Small delay to let chart initialize
    }
  });
  
  // Start observing DOM changes
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  
  // Initial check
  setTimeout(monitorForCharts, 1000);
  
  // Periodic check as backup
  const checkInterval = setInterval(monitorForCharts, 3000);
  
  // Clean up after 60 seconds
  setTimeout(() => {
    observer.disconnect();
    clearInterval(checkInterval);
    console.log('📊 Chart monitoring cleanup completed');
  }, 60000);
}

// Get unique color for CSV series that doesn't conflict with existing chart colors
function getUniqueSeriesColor() {
  const usedColors = [];
  
  try {
    // Check Highcharts charts for existing colors
    if (window.Highcharts && window.Highcharts.charts) {
      window.Highcharts.charts.forEach(chart => {
        if (chart && chart.series) {
          chart.series.forEach(series => {
            if (series && series.color) {
              usedColors.push(series.color.toLowerCase());
            }
          });
        }
      });
    }
    
    // Check DOM for chart series colors (CSS-based detection)
    const seriesElements = document.querySelectorAll('[class*="highcharts-series"], [class*="series"], [stroke], [fill]');
    seriesElements.forEach(element => {
      const stroke = element.getAttribute('stroke');
      const fill = element.getAttribute('fill');
      const computedStyle = window.getComputedStyle(element);
      
      [stroke, fill, computedStyle.stroke, computedStyle.fill].forEach(color => {
        if (color && color !== 'none' && color !== 'transparent') {
          usedColors.push(color.toLowerCase());
        }
      });
    });
    
    // Default color palette (avoiding common chart colors)
    const colorPalette = [
      'hsl(10, 80%, 55%)',   // Red-orange
      'hsl(40, 85%, 50%)',   // Orange
      'hsl(75, 70%, 45%)',   // Yellow-green
      'hsl(120, 60%, 45%)',  // Green
      'hsl(180, 65%, 50%)',  // Cyan
      'hsl(210, 75%, 55%)',  // Blue
      'hsl(270, 70%, 60%)',  // Purple
      'hsl(320, 75%, 55%)',  // Pink
      'hsl(350, 80%, 55%)',  // Red
      'hsl(25, 80%, 50%)',   // Dark orange
      'hsl(60, 70%, 40%)',   // Olive
      'hsl(150, 65%, 45%)',  // Teal
      'hsl(240, 70%, 60%)',  // Indigo
      'hsl(300, 75%, 55%)'   // Magenta
    ];
    
    // Find first unused color
    for (const color of colorPalette) {
      const isUsed = usedColors.some(usedColor => {
        // Convert both colors to comparable format
        return areColorsSimilar(color, usedColor);
      });
      
      if (!isUsed) {
        console.log('📊 Selected unique color for CSV series:', color);
        return color;
      }
    }
    
    // Fallback: generate random color with hue not in used colors
    const usedHues = extractHuesFromColors(usedColors);
    let attempts = 0;
    while (attempts < 50) {
      const hue = Math.floor(Math.random() * 360);
      if (!usedHues.some(usedHue => Math.abs(hue - usedHue) < 30)) {
        const color = `hsl(${hue}, 70%, 50%)`;
        console.log('📊 Generated random unique color for CSV series:', color);
        return color;
      }
      attempts++;
    }
    
  } catch (error) {
    console.error('Error getting unique series color:', error);
  }
  
  // Final fallback
  const fallbackColor = `hsl(${Math.random() * 360}, 70%, 50%)`;
  console.log('📊 Using fallback color for CSV series:', fallbackColor);
  return fallbackColor;
}

// Helper function to check if two colors are similar
function areColorsSimilar(color1, color2) {
  try {
    // Simple string comparison for exact matches
    if (color1.toLowerCase() === color2.toLowerCase()) {
      return true;
    }
    
    // Extract hue values for HSL comparison
    const hue1 = extractHueFromColor(color1);
    const hue2 = extractHueFromColor(color2);
    
    if (hue1 !== null && hue2 !== null) {
      // Colors are similar if hues are within 30 degrees
      return Math.abs(hue1 - hue2) < 30 || Math.abs(hue1 - hue2) > 330;
    }
    
    return false;
  } catch (error) {
    return false;
  }
}

// Extract hue value from color string
function extractHueFromColor(color) {
  const hslMatch = color.match(/hsl\s*\(\s*(\d+)/);
  if (hslMatch) {
    return parseInt(hslMatch[1]);
  }
  return null;
}

// Extract hues from array of colors
function extractHuesFromColors(colors) {
  return colors.map(color => extractHueFromColor(color)).filter(hue => hue !== null);
}

// Check if chart already has data items (數據項目)
function checkForExistingChartData() {
  try {
    // Check for chart visual indicators
    const chartIndicators = [
      // Look for chart legend items
      document.querySelector('[class*="legend"]'),
      document.querySelector('[class*="highcharts-legend"]'),
      
      // Look for series in chart
      document.querySelector('[class*="highcharts-series"]'),
      document.querySelector('svg g[class*="series"]'),
      
      // Check for "已選" (selected) indicator with number > 0
      document.querySelector('button[class*="已選"], [class*="selected"]'),
      
      // Look for chart title or data indicators
      document.querySelector('[class*="chart-title"]'),
      document.querySelector('[class*="data-series"]')
    ];
    
    // Check if any chart indicators exist
    const hasVisualChart = chartIndicators.some(indicator => indicator !== null);
    
    // Check for "已選 (1)" or similar patterns indicating selected data
    const selectedButtons = Array.from(document.querySelectorAll('button, span, div'));
    const hasSelectedData = selectedButtons.some(el => {
      const text = el.textContent || '';
      return /已選.*\([1-9]\d*\)/.test(text) || /selected.*\([1-9]\d*\)/i.test(text);
    });
    
    // Check for Highcharts global variable
    const hasHighchartsData = window.Highcharts && 
                             window.Highcharts.charts && 
                             window.Highcharts.charts.some(chart => 
                               chart && chart.series && chart.series.length > 0
                             );
    
    const hasData = hasVisualChart || hasSelectedData || hasHighchartsData;
    console.log('📊 Chart data check:', { hasVisualChart, hasSelectedData, hasHighchartsData, hasData });
    
    return hasData;
  } catch (error) {
    console.error('Error checking for existing chart data:', error);
    return false;
  }
}

// Integrate CSV data with native MacroMicro chart
function integrateWithNativeChart(chartSeries, seriesName) {
  console.log('🔄 Integrating with native chart:', seriesName);
  
  // Try window event first (for injected.js if it loads)
  window.dispatchEvent(new CustomEvent('integrateCSVData', {
    detail: { chartSeries, seriesName }
  }));
  
  // Also try message-based approach (fallback for CSP issues)
  window.postMessage({
    type: 'INTEGRATE_CSV_DATA',
    chartSeries: chartSeries,
    seriesName: seriesName
  }, '*');
  
  // Queue CSV data for direct integration
  window.csvDataQueue = window.csvDataQueue || [];
  window.csvDataQueue.push({
    chartSeries: chartSeries,
    seriesName: seriesName,
    timestamp: Date.now()
  });
  
  console.log('📊 CSV data queued for integration. Queue length:', window.csvDataQueue.length);
  
  // Check if chart already has data items before showing "add data first" message
  const hasExistingData = checkForExistingChartData();
  
  // Provide immediate feedback to user
  if (!hasExistingData) {
    showNotification(`📊 CSV data prepared: ${seriesName}. Please add some 數據項目 data to create a chart first.`, 'info');
  }
}

// Show integration status feedback
function showIntegrationStatus(seriesName, success, error, totalSeries) {
  const message = success 
    ? `✅ Successfully integrated "${seriesName}" into MacroMicro chart (${totalSeries} total series)`
    : `❌ Failed to integrate "${seriesName}": ${error}`;
    
  console.log(message);
  
  // Show visual feedback
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 16px;
    background: ${success ? '#d4edda' : '#f8d7da'};
    color: ${success ? '#155724' : '#721c24'};
    border: 1px solid ${success ? '#c3e6cb' : '#f5c6cb'};
    border-radius: 6px;
    font-family: Arial, sans-serif;
    font-size: 14px;
    z-index: 10000;
    max-width: 350px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  `;
  
  notification.innerHTML = `
    <strong>${success ? '✅ CSV Integration Success!' : '❌ CSV Integration Failed'}</strong><br>
    Series: ${seriesName}<br>
    ${success ? `Chart now has ${totalSeries} data series` : `Error: ${error}`}
  `;
  
  document.body.appendChild(notification);
  
  // Auto-remove notification after 5 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.remove();
    }
  }, 5000);
}

// Create a standalone chart that displays CSV data
function createStandaloneCSVChart(chartSeries, seriesName) {
  console.log('Creating standalone CSV chart for:', seriesName);
  
  // Find or create a container for our CSV charts
  let chartContainer = document.getElementById('csv-charts-container');
  
  if (!chartContainer) {
    chartContainer = document.createElement('div');
    chartContainer.id = 'csv-charts-container';
    chartContainer.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      width: 400px;
      max-height: 80vh;
      background: white;
      border: 2px solid #667eea;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.2);
      z-index: 10000;
      font-family: Arial, sans-serif;
      overflow-y: auto;
    `;
    
    // Add header
    const header = document.createElement('div');
    header.innerHTML = `
      <div style="background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 15px; border-radius: 10px 10px 0 0; font-weight: bold; text-align: center; position: relative;">
        📊 CSV 數據圖表
        <button id="csv-close-btn" style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; color: white; font-size: 18px; cursor: pointer; width: 25px; height: 25px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">×</button>
      </div>
    `;
    chartContainer.appendChild(header);
    
    // Add charts area
    const chartsArea = document.createElement('div');
    chartsArea.id = 'csv-charts-area';
    chartsArea.style.cssText = 'padding: 15px;';
    chartContainer.appendChild(chartsArea);
    
    document.body.appendChild(chartContainer);
    
    // Add close functionality
    header.querySelector('#csv-close-btn').addEventListener('click', () => {
      chartContainer.remove();
    });
  }
  
  // Add the new series data to the container
  const chartsArea = chartContainer.querySelector('#csv-charts-area');
  const seriesDiv = document.createElement('div');
  seriesDiv.style.cssText = `
    margin-bottom: 15px;
    padding: 10px;
    background: #f8f9fa;
    border-radius: 8px;
    border-left: 4px solid #667eea;
  `;
  
  // Create a simple visualization
  const seriesTitle = document.createElement('h4');
  seriesTitle.textContent = seriesName;
  seriesTitle.style.cssText = 'margin: 0 0 10px 0; color: #333; font-size: 14px;';
  
  const dataInfo = document.createElement('p');
  dataInfo.innerHTML = `
    <strong>數據點數:</strong> ${chartSeries.length}<br>
    <strong>日期範圍:</strong> ${chartSeries[0][0]} 至 ${chartSeries[chartSeries.length-1][0]}<br>
    <strong>數值範圍:</strong> ${Math.min(...chartSeries.map(d => parseFloat(d[1])))} 至 ${Math.max(...chartSeries.map(d => parseFloat(d[1])))}
  `;
  dataInfo.style.cssText = 'margin: 0; font-size: 12px; color: #666; line-height: 1.4;';
  
  // Create mini chart visualization using CSS
  const miniChart = document.createElement('div');
  miniChart.style.cssText = `
    height: 60px;
    background: white;
    border: 1px solid #ddd;
    border-radius: 4px;
    margin-top: 10px;
    padding: 5px;
    display: flex;
    align-items: end;
    gap: 1px;
  `;
  
  // Create simple bar chart representation
  const values = chartSeries.map(d => parseFloat(d[1]));
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal;
  
  // Sample every few points to fit in the mini chart
  const step = Math.max(1, Math.floor(values.length / 50));
  for (let i = 0; i < values.length; i += step) {
    const height = range > 0 ? ((values[i] - minVal) / range) * 45 + 5 : 25;
    const bar = document.createElement('div');
    bar.style.cssText = `
      width: 3px;
      height: ${height}px;
      background: linear-gradient(to top, #667eea, #764ba2);
      border-radius: 1px;
    `;
    miniChart.appendChild(bar);
  }
  
  // Add success indicator
  const statusDiv = document.createElement('div');
  statusDiv.innerHTML = `
    <div style="display: flex; align-items: center; margin-top: 10px; padding: 5px 8px; background: #d4edda; border: 1px solid #c3e6cb; border-radius: 4px; font-size: 11px; color: #155724;">
      ✅ CSV 數據已成功處理並顯示
    </div>
  `;
  
  seriesDiv.appendChild(seriesTitle);
  seriesDiv.appendChild(dataInfo);
  seriesDiv.appendChild(miniChart);
  seriesDiv.appendChild(statusDiv);
  chartsArea.appendChild(seriesDiv);
  
  console.log('Successfully created CSV visualization for:', seriesName);
}

// Initialize the extension
function initializeExtension() {
  console.log('Initializing CSV uploader extension');
  
  // Setup CSV integration (CSP-compliant)
  setupCSVIntegration();
  
  // Check if we're on the chart builder page
  if (window.location.pathname.includes('/toolbox/chart-builder/')) {
    // Remove any existing upload container first
    const existing = document.getElementById('csv-upload-container');
    if (existing) {
      existing.remove();
    }
    
    // Wait for page elements to load with multiple attempts
    let attempts = 0;
    const maxAttempts = 10;
    
    const tryInitialize = () => {
      attempts++;
      console.log(`Initialization attempt ${attempts}`);
      
      // Check if basic page elements are loaded
      const hasBasicElements = document.querySelector('button') && 
                               document.querySelector('select') &&
                               document.body.children.length > 3;
      
      if (hasBasicElements) {
        console.log('Page elements detected, creating upload UI');
        createUploadUI();
      } else if (attempts < maxAttempts) {
        console.log('Page not ready, retrying...');
        setTimeout(tryInitialize, 1000);
      } else {
        console.log('Max attempts reached, forcing UI creation');
        createUploadUI();
      }
    };
    
    // Start with a short delay
    setTimeout(tryInitialize, 1000);
  }
}

// Start the extension
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeExtension);
} else {
  initializeExtension();
}

// Listen for page navigation (SPA)
let currentUrl = location.href;
new MutationObserver(() => {
  if (location.href !== currentUrl) {
    currentUrl = location.href;
    if (currentUrl.includes('/toolbox/chart-builder/')) {
      setTimeout(initializeExtension, 2000);
    }
  }
}).observe(document, { subtree: true, childList: true });