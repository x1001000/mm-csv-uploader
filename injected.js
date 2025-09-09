// Injected script to interact with the page's Highcharts instance
(function() {
  'use strict';
  
  console.log('MacroMicro CSV Uploader: Injected script loaded');
  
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
      if (color1.toLowerCase() === color2.toLowerCase()) {
        return true;
      }
      
      const hue1 = extractHueFromColor(color1);
      const hue2 = extractHueFromColor(color2);
      
      if (hue1 !== null && hue2 !== null) {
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
          const uniqueColor = getUniqueSeriesColor();
          chart.addSeries({
            name: seriesName,
            data: data,
            type: 'line',
            color: uniqueColor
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
            
            const uniqueColor = getUniqueSeriesColor();
            chart.addSeries({
              name: seriesName,
              data: data,
              type: 'line',
              color: uniqueColor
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