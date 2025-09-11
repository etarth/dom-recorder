import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

const INJECTION_SCRIPT = `
(function() {
  let isRecording = false;
  
  // Listen for recording commands from parent
  window.addEventListener('message', function(event) {
    if (event.data.type === 'START_RECORDING') {
      isRecording = true;
      startRecording();
    } else if (event.data.type === 'STOP_RECORDING') {
      isRecording = false;
      stopRecording();
    } else if (event.data.type === 'REPLAY_STEP') {
      replayStep(event.data.step);
    }
  });

  function startRecording() {
    // Add click listeners
    document.addEventListener('click', recordClick, true);
    document.addEventListener('input', recordInput, true);
    
    // Track navigation
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;
    
    history.pushState = function() {
      originalPushState.apply(history, arguments);
      recordNavigation(location.href);
    };
    
    history.replaceState = function() {
      originalReplaceState.apply(history, arguments);
      recordNavigation(location.href);
    };
    
    window.addEventListener('popstate', function() {
      recordNavigation(location.href);
    });
  }

  function stopRecording() {
    document.removeEventListener('click', recordClick, true);
    document.removeEventListener('input', recordInput, true);
  }

  function recordClick(event) {
    if (!isRecording) return;
    
    const target = event.target;
    const rect = target.getBoundingClientRect();
    
    const details = {
      tagName: target.tagName.toLowerCase(),
      text: target.textContent?.trim().substring(0, 50),
      selector: generateSelector(target),
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      id: target.id,
      className: target.className
    };
    
    parent.postMessage({
      type: 'INTERACTION_RECORDED',
      interactionType: 'click',
      details: details
    }, '*');
  }

  function recordInput(event) {
    if (!isRecording) return;
    
    const target = event.target;
    
    const details = {
      tagName: target.tagName.toLowerCase(),
      selector: generateSelector(target),
      value: target.value,
      id: target.id,
      name: target.name,
      type: target.type
    };
    
    parent.postMessage({
      type: 'INTERACTION_RECORDED',
      interactionType: 'input',
      details: details
    }, '*');
  }

  function recordNavigation(url) {
    if (!isRecording) return;
    
    parent.postMessage({
      type: 'INTERACTION_RECORDED',
      interactionType: 'navigate',
      details: { url: url }
    }, '*');
  }

  function generateSelector(element) {
    if (element.id) {
      return '#' + element.id;
    }
    
    let selector = element.tagName.toLowerCase();
    
    if (element.className) {
      selector += '.' + element.className.split(' ').join('.');
    }
    
    // Add nth-child if needed for uniqueness
    const parent = element.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(
        child => child.tagName === element.tagName
      );
      if (siblings.length > 1) {
        const index = siblings.indexOf(element) + 1;
        selector += ':nth-child(' + index + ')';
      }
    }
    
    return selector;
  }

  function replayStep(step) {
    switch (step.type) {
      case 'click':
        replayClick(step);
        break;
      case 'input':
        replayInput(step);
        break;
      case 'navigate':
        if (step.url) {
          window.location.href = step.url;
        }
        break;
    }
  }

  function replayClick(step) {
    let element = null;
    
    // Try to find element by selector
    if (step.selector) {
      try {
        element = document.querySelector(step.selector);
      } catch (e) {
        console.warn('Invalid selector:', step.selector);
      }
    }
    
    // Fallback: find by text content
    if (!element && step.text) {
      const allElements = document.querySelectorAll('*');
      for (let el of allElements) {
        if (el.textContent?.trim().includes(step.text)) {
          element = el;
          break;
        }
      }
    }
    
    // Fallback: find by coordinates
    if (!element && step.x && step.y) {
      element = document.elementFromPoint(step.x, step.y);
    }
    
    if (element) {
      // Highlight element briefly
      const originalStyle = element.style.cssText;
      element.style.cssText += '; outline: 3px solid red !important;';
      
      setTimeout(() => {
        element.style.cssText = originalStyle;
        element.click();
      }, 500);
    }
  }

  function replayInput(step) {
    let element = null;
    
    if (step.selector) {
      try {
        element = document.querySelector(step.selector);
      } catch (e) {
        console.warn('Invalid selector:', step.selector);
      }
    }
    
    if (element && element.tagName.toLowerCase() === 'input') {
      // Highlight element briefly
      const originalStyle = element.style.cssText;
      element.style.cssText += '; outline: 3px solid blue !important;';
      
      setTimeout(() => {
        element.style.cssText = originalStyle;
        element.value = step.value || '';
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      }, 500);
    }
  }
})();
`;

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const targetUrl = searchParams.get('url');

  if (!targetUrl) {
    return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 });
  }

  try {
    // Validate URL
    new URL(targetUrl);
    
    const response = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; NextJS-Proxy/1.0)',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const contentType = response.headers.get('content-type') || '';
    
    if (contentType.includes('text/html')) {
      let html = await response.text();
      
      // Parse HTML with cheerio
      const $ = cheerio.load(html);
      
      // Inject our recording script
      $('head').append(`<script>${INJECTION_SCRIPT}</script>`);
      
      // Fix relative URLs to absolute
      const baseUrl = new URL(targetUrl);
      
      // Fix script sources
      $('script[src]').each((_, el) => {
        const src = $(el).attr('src');
        if (src && !src.startsWith('http') && !src.startsWith('//')) {
          $(el).attr('src', new URL(src, baseUrl).href);
        }
      });
      
      // Fix link hrefs
      $('link[href]').each((_, el) => {
        const href = $(el).attr('href');
        if (href && !href.startsWith('http') && !href.startsWith('//')) {
          $(el).attr('href', new URL(href, baseUrl).href);
        }
      });
      
      // Fix image sources
      $('img[src]').each((_, el) => {
        const src = $(el).attr('src');
        if (src && !src.startsWith('http') && !src.startsWith('//')) {
          $(el).attr('src', new URL(src, baseUrl).href);
        }
      });
      
      // Add base tag for remaining relative URLs
      $('head').prepend(`<base href="${baseUrl.origin}${baseUrl.pathname}" />`);
      
      html = $.html();
      
      return new NextResponse(html, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Frame-Options': 'SAMEORIGIN',
          'Content-Security-Policy': "frame-ancestors 'self'",
        },
      });
    } else {
      // For non-HTML content, just proxy it through
      const buffer = await response.arrayBuffer();
      return new NextResponse(buffer, {
        headers: {
          'Content-Type': contentType,
        },
      });
    }
  } catch (error) {
    console.error('Proxy error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      { error: 'Failed to fetch the requested URL', details: errorMessage },
      { status: 500 }
    );
  }
}