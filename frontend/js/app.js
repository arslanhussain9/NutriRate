document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. Family Profile Logic ---
    const familyList = document.getElementById('family-list');
    const addMemberBtn = document.getElementById('add-member-btn');
    let familyProfiles = JSON.parse(localStorage.getItem('nutrirate_family')) || [];

    function renderFamilyProfiles() {
        if (!familyList) return;
        if (familyProfiles.length === 0) {
            familyList.innerHTML = '<p class="text-muted">No family members added yet.</p>';
            return;
        }

        let html = '';
        familyProfiles.forEach((profile, index) => {
            let colorClass = profile.condition === 'none' ? 'text-success' : 
                             (profile.condition === 'diabetes' || profile.condition === 'high_bp' ? 'text-danger' : 'text-warning');
            let conditionText = profile.condition.replace('_', ' ').toUpperCase();
            
            html += `
                <div class="feature-card" style="padding: 15px; margin-bottom: 15px; display: flex; justify-content: space-between; align-items: center; border: 1px solid var(--border-light); border-radius: 12px;">
                    <div>
                        <strong style="display: block; margin-bottom: 4px;">${profile.name}</strong>
                        <p class="${colorClass}" style="font-size: 0.85rem; margin: 0; font-weight: 600;">${conditionText}</p>
                    </div>
                    <i class="fa-solid fa-trash text-muted-light" style="cursor: pointer;" onclick="removeProfile(${index})"></i>
                </div>
            `;
        });
        familyList.innerHTML = html;
    }

    if (addMemberBtn) {
        addMemberBtn.addEventListener('click', () => {
            const nameInput = document.getElementById('member-name');
            const conditionInput = document.getElementById('member-condition');
            
            const name = nameInput.value.trim();
            const condition = conditionInput.value;
            
            familyProfiles.push({ name, condition });
            localStorage.setItem('nutrirate_family', JSON.stringify(familyProfiles));
            renderFamilyProfiles();
        });
        renderFamilyProfiles();
    }

    window.removeProfile = function(index) {
        familyProfiles.splice(index, 1);
        localStorage.setItem('nutrirate_family', JSON.stringify(familyProfiles));
        renderFamilyProfiles();
    }

    // --- 2. File Upload & DB Search Logic (Scan & Ingredient Scan) ---
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const imagePreview = document.getElementById('image-preview');
    const uploadPrompt = document.getElementById('upload-prompt');
    const analyzeBtn = document.getElementById('analyze-btn');
    const loadingSpinner = document.getElementById('loading-spinner');
    const spinnerText = document.getElementById('spinner-text');

    const searchDbBtn = document.getElementById('search-db-btn');
    const barcodeInput = document.getElementById('barcode-input');

    if (searchDbBtn && barcodeInput) {
        searchDbBtn.addEventListener('click', async () => {
            const barcode = barcodeInput.value.trim();
            if (!barcode) return alert('Please enter a barcode.');

            loadingSpinner.classList.remove('hidden');
            if(spinnerText) spinnerText.innerText = 'Checking Database...';

            try {
                const res = await fetch('http://localhost:5000/api/product/search', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ barcode, familyProfiles })
                });
                
                const data = await res.json();
                
                loadingSpinner.classList.add('hidden');

                if (res.status === 404) {
                    alert('Product not found in database. Please upload the ingredient label to analyze it!');
                    return;
                }

                if (data.error) {
                    alert('Error: ' + data.error);
                    return;
                }

                data.productName = "Product " + barcode; // Simple placeholder
                sessionStorage.setItem('nutrirate_result', JSON.stringify(data));
                window.location.href = 'product-result.html';

            } catch (error) {
                console.error('Backend connection error:', error);
                alert('Could not connect to backend. Make sure it is running and MongoDB is connected.');
                loadingSpinner.classList.add('hidden');
            }
        });
    }

    if (fileInput && dropZone) {
        fileInput.addEventListener('change', function() {
            handleFiles(this.files);
        });

        // Drag and drop events
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, preventDefaults, false);
        });

        function preventDefaults(e) {
            e.preventDefault();
            e.stopPropagation();
        }

        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
        });

        dropZone.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            
            // Assign the dropped files to the file input so the rest of the logic works
            fileInput.files = files;
            handleFiles(files);
        });

        function handleFiles(files) {
            if (files && files[0]) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    imagePreview.src = e.target.result;
                    imagePreview.classList.remove('hidden');
                    if(uploadPrompt) uploadPrompt.classList.add('hidden');
                    if(analyzeBtn) analyzeBtn.classList.remove('hidden');
                }
                reader.readAsDataURL(files[0]);
            }
        }
    }

    if (analyzeBtn) {
        analyzeBtn.addEventListener('click', async () => {
            const file = fileInput.files[0];
            if (!file) return alert('Please upload an image first.');

            analyzeBtn.classList.add('hidden');
            if(document.getElementById('fallback-prompt')) document.getElementById('fallback-prompt').classList.add('hidden');
            loadingSpinner.classList.remove('hidden');
            if(spinnerText) spinnerText.innerText = 'Processing with Gemini AI...';

            const formData = new FormData();
            formData.append('image', file);
            formData.append('familyProfiles', JSON.stringify(familyProfiles));
            
            // If there's a barcode provided, send it so the backend can save/learn
            if (barcodeInput && barcodeInput.value.trim()) {
                formData.append('barcode', barcodeInput.value.trim());
            } else {
                // Generate a random barcode for demo auto-learning if not provided
                formData.append('barcode', 'DEMO-' + Math.floor(Math.random() * 100000));
            }

            try {
                const res = await fetch('http://localhost:5000/api/analyze/image', {
                    method: 'POST',
                    body: formData
                });
                
                const data = await res.json();
                
                if (data.error) {
                    alert('Error: ' + data.error);
                    loadingSpinner.classList.add('hidden');
                    analyzeBtn.classList.remove('hidden');
                    return;
                }

                sessionStorage.setItem('nutrirate_result', JSON.stringify(data));
                window.location.href = 'product-result.html';

            } catch (error) {
                console.error('Backend connection error:', error);
                alert('Could not connect to backend server. Make sure it is running on port 5000.');
                loadingSpinner.classList.add('hidden');
                analyzeBtn.classList.remove('hidden');
            }
        });
    }

    // --- 3. Result Page Rendering ---
    const resultContainer = document.getElementById('result-container');
    if (resultContainer) {
        const resultData = JSON.parse(sessionStorage.getItem('nutrirate_result'));
        
        if (!resultData) {
            resultContainer.innerHTML = `
                <div class="text-center" style="padding: 50px;">
                    <i class="fa-solid fa-triangle-exclamation text-warning" style="font-size: 3rem;"></i>
                    <p class="mt-3 text-muted">No scan data found. Please scan a product first.</p>
                    <a href="scan.html" class="btn btn-primary btn-round mt-3">Go to Scanner</a>
                </div>
            `;
            return;
        }

        const score = parseFloat(resultData.rating) || 0;
        let fullStars = Math.round(score);
        
        let starsHtml = '';
        for(let i=1; i<=5; i++) {
            if (i <= fullStars) {
                starsHtml += '<i class="fa-solid fa-star"></i>';
            } else {
                starsHtml += '<i class="fa-regular fa-star"></i>';
            }
        }

        let warningsHtml = '';
        if (resultData.warnings && resultData.warnings.length > 0) {
            resultData.warnings.forEach(w => {
                warningsHtml += `
                    <div style="background: #fef2f2; border: 1px solid #fecaca; color: #ef4444; padding: 15px; border-radius: 12px; margin-bottom: 10px;">
                        <i class="fa-solid fa-triangle-exclamation"></i> <strong>${w.profile}</strong><br>
                        <span style="font-size: 0.85rem;">${w.alert}</span>
                    </div>
                `;
            });
        } else {
            warningsHtml = '<p class="text-success"><i class="fa-solid fa-check-circle"></i> No family health risks detected!</p>';
        }

        let ingredientsHtml = '';
        if (resultData.ingredientsAnalyzed && resultData.ingredientsAnalyzed.length > 0) {
            resultData.ingredientsAnalyzed.forEach(ing => {
                const riskValue = ing.riskScore || 0;
                const ingStars = riskValue > 0 ? 5 : (riskValue === 0 ? 3 : (riskValue < -1 ? 1 : 2));
                let ingStarsHtml = '';
                for(let i=0; i<5; i++) {
                    if(i < ingStars) ingStarsHtml += '<i class="fa-solid fa-star"></i>';
                    else ingStarsHtml += '<i class="fa-regular fa-star" style="opacity: 0.3;"></i>';
                }

                let color = riskValue > 0 ? 'var(--success)' : (riskValue === 0 ? 'var(--warning)' : '#ef4444');

                ingredientsHtml += `
                    <li style="display: flex; justify-content: space-between; padding: 10px; border-bottom: 1px solid var(--border-light);">
                        <span style="font-weight: 500; text-transform: capitalize;">${ing.name}</span>
                        <span style="color: ${color};">${ingStarsHtml}</span>
                    </li>
                `;
            });
        } else {
            ingredientsHtml = '<li>No recognized ingredients found.</li>';
        }

        resultContainer.innerHTML = `
            <div class="text-center mb-5">
                <h2 class="mb-2">${resultData.productName || 'Analyzed Product'}</h2>
                <div style="font-size: 1.5rem; color: #f59e0b;">
                    ${starsHtml}
                    <span class="text-dark" style="font-size: 1.2rem; font-weight: bold; margin-left: 10px;">(${score.toFixed(1)})</span>
                </div>
                ${resultData.message ? `<p class="text-muted mt-2" style="font-size: 0.9rem;">${resultData.message}</p>` : ''}
            </div>

            <div class="features-grid" style="grid-template-columns: 1fr 1fr; gap: 30px; margin-bottom: 40px;">
                <div>
                    <h4 class="mb-3">Health Warnings</h4>
                    ${warningsHtml}
                </div>
                <div>
                    <h4 class="mb-3">Ingredient Ratings</h4>
                    <ul style="list-style: none; padding: 0;">
                        ${ingredientsHtml}
                    </ul>
                </div>
            </div>

            <div class="text-center" style="margin-top: 40px; padding-top: 40px; border-top: 1px solid var(--border-light);">
                <h4 class="mb-3">Raw AI Text Extraction</h4>
                <p style="font-size: 0.8rem; color: var(--text-muted); background: var(--bg-light-alt); padding: 10px; border-radius: 8px;">
                    ${resultData.extractedText ? resultData.extractedText.substring(0, 200) + '...' : 'Data loaded from database.'}
                </p>
            </div>
        `;
    }
});
