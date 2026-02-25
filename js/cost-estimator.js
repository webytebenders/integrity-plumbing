/* ============================================
   INTEGRITY PLUMBING — Cost Estimator
   ============================================ */

(function() {
    'use strict';

    var prices = {
        'drain-cleaning':        { min: 150,  max: 350,  label: 'Drain Cleaning' },
        'water-heater-repair':   { min: 150,  max: 500,  label: 'Water Heater Repair' },
        'water-heater-replace':  { min: 800,  max: 2500, label: 'Water Heater Replacement' },
        'slab-leak-detection':   { min: 200,  max: 500,  label: 'Slab Leak Detection' },
        'slab-leak-repair':      { min: 1500, max: 4000, label: 'Slab Leak Repair' },
        'gas-line-repair':       { min: 200,  max: 800,  label: 'Gas Line Repair' },
        'gas-line-install':      { min: 500,  max: 2000, label: 'Gas Line Installation' },
        'toilet-repair':         { min: 100,  max: 300,  label: 'Toilet Repair' },
        'toilet-replace':        { min: 250,  max: 600,  label: 'Toilet Replacement' },
        'faucet':                { min: 100,  max: 350,  label: 'Faucet Repair / Replace' },
        'garbage-disposal':      { min: 150,  max: 400,  label: 'Garbage Disposal' },
        'pipe-repair':           { min: 200,  max: 1000, label: 'Pipe Repair' },
        'repiping':              { min: 4000, max: 15000, label: 'Repiping (Whole House)' },
        'sewer-line':            { min: 1000, max: 5000, label: 'Sewer Line Repair' },
        'kitchen-bath':          { min: 500,  max: 5000, label: 'Kitchen / Bath Plumbing' }
    };

    var serviceMap = {
        'drain-cleaning': 'drain',
        'water-heater-repair': 'water-heater',
        'water-heater-replace': 'water-heater',
        'slab-leak-detection': 'leak',
        'slab-leak-repair': 'leak',
        'gas-line-repair': 'gas',
        'gas-line-install': 'gas',
        'toilet-repair': 'other',
        'toilet-replace': 'other',
        'faucet': 'other',
        'garbage-disposal': 'other',
        'pipe-repair': 'leak',
        'repiping': 'leak',
        'sewer-line': 'drain',
        'kitchen-bath': 'remodel'
    };

    var calculateBtn = document.getElementById('est-calculate');
    var resultContainer = document.getElementById('estimator-result');
    var serviceSelect = document.getElementById('est-service');
    var urgencyInput = document.getElementById('est-urgency');
    var propertyInput = document.getElementById('est-property');

    if (!calculateBtn || !resultContainer || !serviceSelect) return;

    /* --- Chip selectors --- */
    var chipRows = document.querySelectorAll('.est-chip-row');
    chipRows.forEach(function(row) {
        var chips = row.querySelectorAll('.est-chip');
        chips.forEach(function(chip) {
            chip.addEventListener('click', function() {
                var name = chip.getAttribute('data-name');
                var value = chip.getAttribute('data-value');

                // Deselect siblings
                chips.forEach(function(c) { c.classList.remove('selected'); });
                chip.classList.add('selected');

                // Update hidden input
                var hidden = document.getElementById(name.replace('est_', 'est-'));
                if (hidden) hidden.value = value;
            });
        });
    });

    /* --- Calculate --- */
    calculateBtn.addEventListener('click', function() {
        var service = serviceSelect.value;
        if (!service || !prices[service]) {
            resultContainer.innerHTML =
                '<div class="est-placeholder">' +
                    '<div class="est-placeholder-icon" style="color:var(--color-emergency);">' +
                        '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>' +
                    '</div>' +
                    '<h3>Select a Service</h3>' +
                    '<p>Please choose a service type from the dropdown to see pricing.</p>' +
                '</div>';
            return;
        }

        var price = prices[service];
        var urgency = urgencyInput ? urgencyInput.value : 'routine';
        var property = propertyInput ? propertyInput.value : 'residential';

        var min = price.min;
        var max = price.max;
        var modifier = '';

        if (urgency === 'emergency') {
            min = Math.round(min * 1.5);
            max = Math.round(max * 1.5);
            modifier = 'Emergency rates may apply (+50%)';
        } else if (urgency === 'soon') {
            min = Math.round(min * 1.1);
            max = Math.round(max * 1.1);
            modifier = 'Priority scheduling';
        }

        if (property === 'commercial') {
            min = Math.round(min * 1.2);
            max = Math.round(max * 1.2);
            modifier += (modifier ? ' &bull; ' : '') + 'Commercial rates (+20%)';
        }

        // Build result using DOM methods to avoid innerHTML XSS risks
        var resultDiv = document.createElement('div');
        resultDiv.className = 'est-result-display';

        var nameP = document.createElement('p');
        nameP.className = 'est-service-name';
        nameP.textContent = price.label;
        resultDiv.appendChild(nameP);

        var rangeP = document.createElement('p');
        rangeP.className = 'est-price-range';
        rangeP.textContent = '$' + min.toLocaleString() + ' \u2014 $' + max.toLocaleString();
        resultDiv.appendChild(rangeP);

        var modP = document.createElement('p');
        modP.className = 'est-modifier';
        if (modifier) {
            var modStrong = document.createElement('strong');
            modStrong.textContent = modifier.replace(/\s*&bull;\s*/g, ' \u2022 ');
            modP.appendChild(modStrong);
        } else {
            modP.textContent = 'Standard pricing';
        }
        resultDiv.appendChild(modP);

        var ctaBtn = document.createElement('button');
        ctaBtn.type = 'button';
        ctaBtn.className = 'btn btn-primary est-cta-btn';
        ctaBtn.textContent = 'Get an Accurate Quote';
        resultDiv.appendChild(ctaBtn);

        var freeP = document.createElement('p');
        freeP.style.cssText = 'margin-top:var(--space-sm);font-size:var(--text-xs);color:var(--color-text-light);';
        freeP.textContent = 'Free on-site estimate, no obligation';
        resultDiv.appendChild(freeP);

        resultContainer.textContent = '';
        resultContainer.appendChild(resultDiv);

        // CTA navigates to contact page with prefill
        ctaBtn.addEventListener('click', function() {
            var description = document.getElementById('est-description').value || '';
            var fullDesc = price.label + '. ' + description;
            var contactService = serviceMap[service] || 'other';
            window.location.href = 'contact.html?service=' + encodeURIComponent(contactService) + '&desc=' + encodeURIComponent(fullDesc);
        });
    });
})();
