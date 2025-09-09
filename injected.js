// Injected script to interact with the page's Highcharts instance
(function() {
  'use strict';
  
  console.log('MacroMicro CSV Uploader: Injected script loaded');
  
  // Listen for CSV data events
  document.addEventListener('csvDataReady', function(event) {
    const { chartSeries, seriesName } = event.detail;
    
    console.log('CSV data received:', { chartSeries, seriesName });
    
    // Try to add data to existing Highcharts instance
    if (window.Highcharts && window.Highcharts.charts) {
      const charts = window.Highcharts.charts.filter(chart => chart);
      
      if (charts.length > 0) {
        const chart = charts[0];
        
        try {
          // Convert data format for Highcharts
          const data = chartSeries.map(point => [
            new Date(point[0]).getTime(),
            parseFloat(point[1])
          ]);
          
          // Add new series
          chart.addSeries({
            name: seriesName,
            data: data,
            type: 'line'
          });
          
          console.log('Successfully added series to Highcharts:', seriesName);
          
        } catch (error) {
          console.error('Error adding series to Highcharts:', error);
          
          // Fallback: try to trigger the site's own add functionality
          simulateNativeAddSeries(chartSeries, seriesName);
        }
      } else {
        console.log('No Highcharts instance found, trying fallback method');
        simulateNativeAddSeries(chartSeries, seriesName);
      }
    } else {
      console.log('Highcharts not available, trying fallback method');
      simulateNativeAddSeries(chartSeries, seriesName);
    }
  });
  
  // Fallback method: try to simulate the site's native add series functionality
  function simulateNativeAddSeries(chartSeries, seriesName) {
    console.log('Attempting to simulate native add series functionality');
    
    // Mock the response format that the site expects
    const mockResponse = {
      success: 1,
      chartSeries: [chartSeries],
      showDateList: []
    };
    
    // Try to find and trigger the site's chart update function
    // This might need adjustment based on the actual site implementation
    
    // Look for global functions that might handle chart updates
    const globalFunctions = Object.keys(window).filter(key => 
      typeof window[key] === 'function' && 
      (key.toLowerCase().includes('chart') || 
       key.toLowerCase().includes('series') ||
       key.toLowerCase().includes('update'))
    );
    
    console.log('Found potential chart functions:', globalFunctions);
    
    // Try to intercept XMLHttpRequest to the chart-builder API
    const originalXHR = window.XMLHttpRequest;
    const originalFetch = window.fetch;
    
    // Store original methods to restore later
    setTimeout(() => {
      // Restore original methods after a short delay
      window.XMLHttpRequest = originalXHR;
      window.fetch = originalFetch;
    }, 5000);
    
    // Override XMLHttpRequest temporarily
    window.XMLHttpRequest = function() {
      const xhr = new originalXHR();
      const originalOpen = xhr.open;
      const originalSend = xhr.send;
      
      xhr.open = function(method, url, ...args) {
        if (url.includes('get-series')) {
          console.log('Intercepting get-series request');
          
          // Override the response
          setTimeout(() => {
            Object.defineProperty(xhr, 'response', {
              writable: true,
              value: JSON.stringify(mockResponse)
            });
            Object.defineProperty(xhr, 'responseText', {
              writable: true,
              value: JSON.stringify(mockResponse)
            });
            Object.defineProperty(xhr, 'status', {
              writable: true,
              value: 200
            });
            Object.defineProperty(xhr, 'readyState', {
              writable: true,
              value: 4
            });
            
            if (xhr.onreadystatechange) {
              xhr.onreadystatechange();
            }
            if (xhr.onload) {
              xhr.onload();
            }
          }, 100);
          
          return;
        }
        
        return originalOpen.apply(xhr, [method, url, ...args]);
      };
      
      return xhr;
    };
    
    // Also try to directly manipulate the chart if we can find it
    setTimeout(() => {
      if (window.Highcharts && window.Highcharts.charts) {
        const chart = window.Highcharts.charts.find(c => c && c.renderTo);
        if (chart) {
          try {
            const data = chartSeries.map(point => [
              new Date(point[0]).getTime(),
              parseFloat(point[1])
            ]);
            
            chart.addSeries({
              name: seriesName,
              data: data,
              type: 'line',
              color: `hsl(${Math.random() * 360}, 70%, 50%)` // Random color
            });
            
            console.log('Successfully added CSV data to chart');
          } catch (error) {
            console.error('Failed to add data to chart:', error);
          }
        }
      }
    }, 1000);
  }
  
  // Monitor for Highcharts initialization
  const checkForHighcharts = setInterval(() => {
    if (window.Highcharts && window.Highcharts.charts && window.Highcharts.charts.length > 0) {
      console.log('Highcharts detected, ready for CSV data injection');
      clearInterval(checkForHighcharts);
    }
  }, 1000);
  
  // Clean up after 30 seconds
  setTimeout(() => {
    clearInterval(checkForHighcharts);
  }, 30000);
  
})();