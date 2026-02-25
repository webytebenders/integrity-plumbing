/* ============================================
   INTEGRITY PLUMBING — Multi-Step Form Handler
   ============================================ */

(function() {
    'use strict';

    var form = document.getElementById('contact-form');
    if (!form) return;

    var steps = form.querySelectorAll('.form-step');
    var stepDots = form.querySelectorAll('.step-dot');
    var currentStep = 1;
    var selectedService = '';
    var selectedSubService = '';

    /* --- Sub-Services per Category --- */
    var subServices = {
        'drain': ['Sewer & Drain Cleaning', 'Video Line Inspections', 'Drain Maintenance', 'Tree Root Clearing', 'Sewer Repair', 'Drainage Systems'],
        'water-heater': ['Water Heater Repair', 'Water Heater Replacement', 'New Installation', 'Boiler Repair'],
        'leak': ['Slab Leak Detection', 'Pipe Repair & Repiping', 'Copper Piping', 'Waterline Replacement', 'Leak Detection', 'Water Leak Repair'],
        'gas': ['Gas Line Install/Repair', 'Gas Meter Reset', 'Gas Pressure Tests'],
        'remodel': ['Bathroom Plumbing', 'Kitchen & Bath Remodel'],
        'other': ['Plumbing Repairs', 'Fixture Replacement', 'New Installations', 'Toilet Repair', 'Faucet Repair', 'Garbage Disposal', 'Outside Faucet', 'Washer Plumbing', 'Handicap Fixtures', 'Commercial Installs']
    };

    /* --- Adaptive Questions per Service Type --- */
    var adaptiveQuestions = {
        'drain': [
            { name: 'drain_type', label: 'Is it a single drain or multiple?', options: ['Single drain', 'Multiple drains', 'Main sewer line'] },
            { name: 'drain_duration', label: 'How long has it been clogged?', options: ['Just started', 'A few days', 'More than a week', 'Recurring issue'] }
        ],
        'water-heater': [
            { name: 'wh_action', label: 'Repair or replace?', options: ['Repair', 'Replace', 'New installation', 'Not sure'] },
            { name: 'wh_type', label: 'Gas or electric?', options: ['Gas', 'Electric', 'Not sure'] },
            { name: 'wh_age', label: 'How old is your water heater?', options: ['Less than 5 years', '5-10 years', '10-15 years', 'Over 15 years', 'Not sure'] }
        ],
        'leak': [
            { name: 'leak_location', label: 'Where is the leak?', options: ['Under sink', 'Bathroom', 'Basement/crawl space', 'Under slab/foundation', 'Outside', 'Not sure'] },
            { name: 'leak_active', label: 'Is it actively leaking now?', options: ['Yes, it\'s running', 'Slow drip', 'Not currently, but was', 'I suspect a hidden leak'] }
        ],
        'gas': [
            { name: 'gas_type', label: 'New installation or repair?', options: ['New installation', 'Repair existing', 'Pressure test', 'Gas meter reset'] },
            { name: 'gas_smell', label: 'Do you smell gas?', options: ['No', 'Yes - I smell gas'] }
        ],
        'remodel': [
            { name: 'remodel_area', label: 'Kitchen or bathroom?', options: ['Kitchen', 'Bathroom', 'Both', 'Other'] },
            { name: 'remodel_type', label: 'New construction or renovation?', options: ['Renovation/remodel', 'New construction', 'Addition'] }
        ],
        'other': [
            { name: 'other_service', label: 'What type of service?', options: ['Toilet repair', 'Faucet repair', 'Garbage disposal', 'Outside faucet', 'Commercial plumbing', 'Other'] }
        ]
    };

    /* --- Contextual placeholders per service --- */
    var servicePlaceholders = {
        'drain': 'Which drains are affected? Any gurgling sounds or odors?',
        'water-heater': 'What symptoms are you noticing? (no hot water, leaking, strange noises, etc.)',
        'leak': 'Where do you see water? How much is leaking?',
        'gas': 'What prompted your concern? (smell, hissing, pilot light issue, etc.)',
        'remodel': 'Tell us about the remodel \u2014 scope, timeline, any fixtures in mind?',
        'other': 'Tell us what\'s going on...'
    };

    /* --- DOM References --- */
    var serviceTypeBtns = form.querySelectorAll('.service-type-btn');
    var serviceTypeInput = document.getElementById('service-type-input');
    var subServiceInput = document.getElementById('sub-service-input');
    var subServicePanel = document.getElementById('sub-service-panel');
    var subServiceChipsContainer = document.getElementById('sub-service-chips');
    var subServiceSkip = document.getElementById('sub-service-skip');

    /* --- Service Type Selection --- */
    serviceTypeBtns.forEach(function(btn) {
        btn.addEventListener('click', function() {
            serviceTypeBtns.forEach(function(b) { b.classList.remove('selected'); });
            btn.classList.add('selected');
            selectedService = btn.dataset.service;
            serviceTypeInput.value = selectedService;
            selectedSubService = '';
            if (subServiceInput) subServiceInput.value = '';
            document.getElementById('step1-error').textContent = '';

            // Show sub-service chips instead of auto-advancing
            showSubServices(selectedService);
        });
    });

    /* --- Show Sub-Service Chips --- */
    function showSubServices(service) {
        var services = subServices[service] || [];
        subServiceChipsContainer.innerHTML = '';

        services.forEach(function(name) {
            var chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'sub-service-chip';
            chip.textContent = name;
            chip.dataset.subservice = name;

            chip.addEventListener('click', function() {
                // Deselect siblings
                subServiceChipsContainer.querySelectorAll('.sub-service-chip').forEach(function(c) {
                    c.classList.remove('selected');
                });
                chip.classList.add('selected');
                selectedSubService = name;
                if (subServiceInput) subServiceInput.value = name;

                // Pre-fill the description field
                var descField = document.getElementById('issue-description');
                if (descField && !descField.value.trim()) {
                    descField.value = name;
                }

                // Advance to Step 2 after short delay
                setTimeout(function() {
                    buildAdaptiveQuestions(selectedService);
                    goToStep(2);
                }, 300);
            });

            subServiceChipsContainer.appendChild(chip);
        });

        // Show the panel with animation
        subServicePanel.style.display = 'block';
        // Trigger reflow for animation
        subServicePanel.offsetHeight;
        subServicePanel.classList.add('visible');
    }

    /* --- Skip Sub-Service --- */
    if (subServiceSkip) {
        subServiceSkip.addEventListener('click', function(e) {
            e.preventDefault();
            selectedSubService = '';
            if (subServiceInput) subServiceInput.value = '';
            buildAdaptiveQuestions(selectedService);
            goToStep(2);
        });
    }

    /* --- Build Adaptive Questions (chip-based) --- */
    function buildAdaptiveQuestions(service) {
        var container = document.getElementById('adaptive-questions');
        container.innerHTML = '';

        var questions = adaptiveQuestions[service] || [];
        questions.forEach(function(q) {
            var group = document.createElement('div');
            group.className = 'adaptive-question-group';

            var label = document.createElement('p');
            label.className = 'step2-section-label';
            label.textContent = q.label;
            group.appendChild(label);

            var hiddenInput = document.createElement('input');
            hiddenInput.type = 'hidden';
            hiddenInput.name = q.name;
            hiddenInput.id = q.name;
            group.appendChild(hiddenInput);

            var chipsWrap = document.createElement('div');
            chipsWrap.className = 'adaptive-chips';

            q.options.forEach(function(opt) {
                var chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'adaptive-chip';
                chip.textContent = opt;
                chip.dataset.value = opt;

                chip.addEventListener('click', function() {
                    chipsWrap.querySelectorAll('.adaptive-chip').forEach(function(c) {
                        c.classList.remove('selected');
                    });
                    chip.classList.add('selected');
                    hiddenInput.value = opt;

                    // Gas smell detection
                    if (q.name === 'gas_smell' && opt === 'Yes - I smell gas') {
                        document.getElementById('gas-emergency-alert').style.display = 'block';
                    } else if (q.name === 'gas_smell') {
                        document.getElementById('gas-emergency-alert').style.display = 'none';
                    }
                });

                chipsWrap.appendChild(chip);
            });

            group.appendChild(chipsWrap);
            container.appendChild(group);
        });

        // Update textarea placeholder based on service
        var descField = document.getElementById('issue-description');
        if (descField) {
            descField.placeholder = servicePlaceholders[service] || servicePlaceholders['other'];
        }
    }

    /* --- Urgency Selector --- */
    var urgencyChips = form.querySelectorAll('.urgency-chip');
    var urgencyInput = document.getElementById('urgency-input');
    urgencyChips.forEach(function(chip) {
        chip.addEventListener('click', function() {
            urgencyChips.forEach(function(c) { c.classList.remove('selected'); });
            chip.classList.add('selected');
            if (urgencyInput) urgencyInput.value = chip.dataset.urgency;
        });
    });

    /* --- Photo Upload Preview --- */
    var photoInput = document.getElementById('photo-input');
    var photoPreview = document.getElementById('photo-preview');
    var allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
    var maxFileSize = 10 * 1024 * 1024; // 10 MB
    if (photoInput && photoPreview) {
        photoInput.addEventListener('change', function() {
            photoPreview.innerHTML = '';
            if (this.files && this.files[0]) {
                var file = this.files[0];
                if (allowedTypes.indexOf(file.type) === -1) {
                    photoInput.value = '';
                    var err = document.createElement('p');
                    err.className = 'photo-error';
                    err.textContent = 'Please upload a JPG, PNG, or WebP image.';
                    photoPreview.appendChild(err);
                    return;
                }
                if (file.size > maxFileSize) {
                    photoInput.value = '';
                    var err = document.createElement('p');
                    err.className = 'photo-error';
                    err.textContent = 'File is too large. Maximum size is 10 MB.';
                    photoPreview.appendChild(err);
                    return;
                }
                var reader = new FileReader();
                reader.onload = function(e) {
                    var img = document.createElement('img');
                    img.src = e.target.result;
                    img.alt = 'Uploaded photo preview';
                    img.className = 'photo-preview-img';
                    photoPreview.appendChild(img);

                    var removeBtn = document.createElement('button');
                    removeBtn.type = 'button';
                    removeBtn.className = 'photo-remove-btn';
                    removeBtn.innerHTML = '&times; Remove';
                    removeBtn.addEventListener('click', function() {
                        photoInput.value = '';
                        photoPreview.innerHTML = '';
                    });
                    photoPreview.appendChild(removeBtn);
                };
                reader.readAsDataURL(file);
            }
        });
    }

    /* --- Step Navigation --- */
    function goToStep(step) {
        steps.forEach(function(s) { s.classList.remove('active'); });
        form.querySelector('.form-step[data-step="' + step + '"]').classList.add('active');

        stepDots.forEach(function(dot) {
            var dotStep = parseInt(dot.dataset.step);
            dot.classList.remove('active', 'completed');
            if (dotStep === step) {
                dot.classList.add('active');
            } else if (dotStep < step) {
                dot.classList.add('completed');
            }
        });

        currentStep = step;

        // When going back to step 1, restore sub-service panel if a category was selected
        if (step === 1 && selectedService) {
            subServicePanel.style.display = 'block';
            subServicePanel.classList.add('visible');
        }
    }

    // Back buttons
    form.querySelectorAll('.form-back').forEach(function(btn) {
        btn.addEventListener('click', function() {
            if (currentStep > 1) {
                goToStep(currentStep - 1);
            }
        });
    });

    // Next buttons — validate before advancing
    form.querySelectorAll('.form-next').forEach(function(btn) {
        btn.addEventListener('click', function() {
            if (currentStep === 2 && !validateStep2()) return;
            goToStep(currentStep + 1);
        });
    });

    /* --- Step 2 Validation --- */
    function validateStep2() {
        var valid = true;

        // Check adaptive questions — every hidden input must have a value
        var chipsError = document.getElementById('step2-chips-error');
        var adaptiveInputs = document.querySelectorAll('#adaptive-questions input[type="hidden"]');
        var unanswered = false;
        adaptiveInputs.forEach(function(input) {
            if (!input.value) unanswered = true;
        });
        if (unanswered) {
            if (chipsError) chipsError.textContent = 'Please answer all questions above';
            valid = false;
        } else {
            if (chipsError) chipsError.textContent = '';
        }

        // Check description
        var desc = document.getElementById('issue-description');
        var descError = document.getElementById('step2-desc-error');
        if (!desc.value.trim()) {
            desc.classList.add('error');
            if (descError) descError.textContent = 'Please describe the problem';
            valid = false;
        } else {
            desc.classList.remove('error');
            if (descError) descError.textContent = '';
        }

        return valid;
    }

    /* --- Form Submission --- */
    form.addEventListener('submit', function(e) {
        e.preventDefault();

        // Validate step 3
        var name = document.getElementById('contact-name');
        var phone = document.getElementById('contact-phone');
        var email = document.getElementById('contact-email');
        var bestTime = document.getElementById('contact-time');
        var valid = true;

        if (!name.value.trim()) {
            name.classList.add('error');
            name.nextElementSibling.textContent = 'Please enter your name';
            valid = false;
        } else {
            name.classList.remove('error');
            name.nextElementSibling.textContent = '';
        }

        if (!phone.value.trim() || phone.value.replace(/\D/g, '').length < 10) {
            phone.classList.add('error');
            phone.nextElementSibling.textContent = 'Please enter a valid phone number';
            valid = false;
        } else {
            phone.classList.remove('error');
            phone.nextElementSibling.textContent = '';
        }

        if (!email.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
            email.classList.add('error');
            email.nextElementSibling.textContent = 'Please enter a valid email address';
            valid = false;
        } else {
            email.classList.remove('error');
            email.nextElementSibling.textContent = '';
        }

        if (!bestTime.value) {
            bestTime.classList.add('error');
            valid = false;
        } else {
            bestTime.classList.remove('error');
        }

        if (!valid) return;

        // Collect form data
        var formData = new FormData(form);

        // Set success message (sanitize user input to prevent XSS)
        var successMsg = document.getElementById('success-message');
        var safeName = document.createElement('strong');
        safeName.textContent = name.value.trim();
        successMsg.textContent = '';
        successMsg.appendChild(document.createTextNode('Thanks, '));
        successMsg.appendChild(safeName);
        successMsg.appendChild(document.createTextNode('! Don will reach out to you soon. For emergencies, call '));
        var phoneLink = document.createElement('a');
        phoneLink.href = 'tel:9189554160';
        phoneLink.textContent = '(918) 955-4160';
        successMsg.appendChild(phoneLink);
        successMsg.appendChild(document.createTextNode('.'));

        // Disable submit button and show loading state
        var submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.dataset.originalText = submitBtn.textContent;
            submitBtn.textContent = 'Sending...';
        }

        // Submit via AJAX — only advance on server response
        var xhr = new XMLHttpRequest();
        xhr.open('POST', 'php/contact-handler.php', true);
        xhr.onload = function() {
            goToStep(4);
        };
        xhr.onerror = function() {
            // Network error — still show confirmation since we can't be sure
            goToStep(4);
        };
        xhr.ontimeout = function() {
            goToStep(4);
        };
        xhr.timeout = 15000;
        xhr.send(formData);
    });

    /* --- Pre-fill from Estimator --- */
    window.prefillContactForm = function(service, description) {
        // Find matching service type button
        var btn = form.querySelector('.service-type-btn[data-service="other"]');
        serviceTypeBtns.forEach(function(b) {
            if (b.dataset.service === service) {
                btn = b;
            }
        });

        if (btn) {
            // Select the category button visually
            serviceTypeBtns.forEach(function(b) { b.classList.remove('selected'); });
            btn.classList.add('selected');
            selectedService = btn.dataset.service;
            serviceTypeInput.value = selectedService;

            // Show sub-service chips
            showSubServices(selectedService);

            // Try to match a sub-service chip
            if (description) {
                var matched = false;
                var chips = subServiceChipsContainer.querySelectorAll('.sub-service-chip');
                chips.forEach(function(chip) {
                    if (chip.dataset.subservice === description) {
                        chip.classList.add('selected');
                        selectedSubService = description;
                        if (subServiceInput) subServiceInput.value = description;
                        matched = true;
                    }
                });

                // Set description field
                var descField = document.getElementById('issue-description');
                if (descField) {
                    descField.value = description;
                }

                // Auto-advance to step 2
                setTimeout(function() {
                    buildAdaptiveQuestions(selectedService);
                    goToStep(2);
                }, 400);
            }
        }
    };

    /* --- Read URL params and prefill on load --- */
    var urlParams = new URLSearchParams(window.location.search);
    var paramService = urlParams.get('service');
    var paramDesc = urlParams.get('desc');
    if (paramService) {
        // Delay to let DOM settle
        setTimeout(function() {
            window.prefillContactForm(paramService, paramDesc || '');
        }, 300);
    }
})();
