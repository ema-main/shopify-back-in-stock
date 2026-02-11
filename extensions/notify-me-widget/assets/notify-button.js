/**
 * Back In Stock - Notify Me Button
 * Handles email capture for out-of-stock products
 */

(function() {
  'use strict';

  // Configuration
  const API_ENDPOINT = window.BIS_API_ENDPOINT || '/apps/back-in-stock/api/waitlist';
  
  // Initialize all notify containers on the page
  function init() {
    const containers = document.querySelectorAll('.bis-notify-container');
    containers.forEach(initContainer);
  }

  function initContainer(container) {
    const productId = container.dataset.productId;
    const variantId = container.dataset.variantId;
    const productTitle = container.dataset.productTitle;
    const variantTitle = container.dataset.variantTitle;
    const productImage = container.dataset.productImage;
    const shopDomain = container.dataset.shopDomain;
    const showCount = container.dataset.showCount === 'true';

    const button = container.querySelector('.bis-notify-button');
    const buttonWrapper = container.querySelector('.bis-button-wrapper');
    const formWrapper = container.querySelector('.bis-form-wrapper');
    const successWrapper = container.querySelector('.bis-success-wrapper');
    const loadingWrapper = container.querySelector('.bis-loading-wrapper');
    const form = container.querySelector('.bis-email-form');
    const emailInput = container.querySelector('.bis-email-input');
    const errorMessage = container.querySelector('.bis-error-message');
    const countElement = container.querySelector('.bis-waitlist-count');

    // Show email form when button is clicked
    if (button) {
      button.addEventListener('click', function() {
        buttonWrapper.style.display = 'none';
        formWrapper.style.display = 'block';
        emailInput.focus();
      });
    }

    // Handle form submission
    if (form) {
      form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = emailInput.value.trim();
        
        if (!validateEmail(email)) {
          showError(errorMessage, 'Please enter a valid email address');
          return;
        }

        // Show loading state
        formWrapper.style.display = 'none';
        loadingWrapper.style.display = 'flex';
        hideError(errorMessage);

        try {
          const response = await submitToWaitlist({
            shop_domain: shopDomain,
            product_id: productId,
            variant_id: variantId,
            product_title: productTitle,
            variant_title: variantTitle,
            product_image: productImage,
            email: email
          });

          if (response.success) {
            // Show success state
            loadingWrapper.style.display = 'none';
            successWrapper.style.display = 'flex';
            
            // Track conversion event
            trackEvent('waitlist_signup', {
              product_id: productId,
              variant_id: variantId
            });
          } else {
            throw new Error(response.error || 'Failed to add to waitlist');
          }
        } catch (error) {
          // Show error and return to form
          loadingWrapper.style.display = 'none';
          formWrapper.style.display = 'block';
          showError(errorMessage, error.message || 'Something went wrong. Please try again.');
        }
      });
    }

    // Fetch and display waitlist count if enabled
    if (showCount && countElement) {
      fetchWaitlistCount(shopDomain, variantId).then(count => {
        if (count > 0) {
          countElement.querySelector('.bis-count-number').textContent = count;
          countElement.style.display = 'block';
        }
      });
    }

    // Listen for variant changes (for product pages with multiple variants)
    document.addEventListener('variant:changed', function(e) {
      if (e.detail && e.detail.variant) {
        container.dataset.variantId = e.detail.variant.id;
        container.dataset.variantTitle = e.detail.variant.title;
        
        // Update visibility based on availability
        if (e.detail.variant.available) {
          container.style.display = 'none';
        } else {
          container.style.display = 'block';
          resetToInitialState();
        }
      }
    });

    function resetToInitialState() {
      buttonWrapper.style.display = 'block';
      formWrapper.style.display = 'none';
      successWrapper.style.display = 'none';
      loadingWrapper.style.display = 'none';
      emailInput.value = '';
      hideError(errorMessage);
    }
  }

  async function submitToWaitlist(data) {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    });

    return response.json();
  }

  async function fetchWaitlistCount(shopDomain, variantId) {
    try {
      const response = await fetch(
        `${API_ENDPOINT}?shop=${encodeURIComponent(shopDomain)}&variant_id=${encodeURIComponent(variantId)}`
      );
      const data = await response.json();
      return data.count || 0;
    } catch (error) {
      console.error('Failed to fetch waitlist count:', error);
      return 0;
    }
  }

  function validateEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  }

  function showError(element, message) {
    if (element) {
      element.textContent = message;
      element.style.display = 'block';
    }
  }

  function hideError(element) {
    if (element) {
      element.style.display = 'none';
    }
  }

  function trackEvent(eventName, data) {
    // Integration with analytics (Shopify, GA, etc.)
    if (typeof window.ShopifyAnalytics !== 'undefined') {
      window.ShopifyAnalytics.lib.track(eventName, data);
    }
    
    // Dispatch custom event for external integrations
    window.dispatchEvent(new CustomEvent('bis:' + eventName, { detail: data }));
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
