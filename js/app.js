/**
 * D&D Magic Item Card Generator
 * Multi-object support with PDF export
 */

document.addEventListener('DOMContentLoaded', () => {
    // ========================================
    // State
    // ========================================
    const state = {
        items: [],
        currentItemId: null,
        currentStep: 1,
        totalSteps: 3,
        imageData: null
    };

    const emptyFormData = () => ({
        id: Date.now(),
        name: '',
        type: '',
        rarity: 'comune',
        requiresAttunement: false,
        description: '',
        hasActivePower: false,
        powerDescription: '',
        powerEffect: '',
        powerDamage: '',
        powerRecharge: '',
        imageData: null
    });

    const rarityLabels = {
        'comune': 'Comune',
        'non-comune': 'Non Comune',
        'raro': 'Raro',
        'molto-raro': 'Molto Raro',
        'leggendario': 'Leggendario',
        'artefatto': 'Artefatto'
    };

    const rarityColors = {
        'comune': '#6b6b6b',
        'non-comune': '#2e7d32',
        'raro': '#1565c0',
        'molto-raro': '#7b1fa2',
        'leggendario': '#f9a825',
        'artefatto': '#c62828'
    };

    // ========================================
    // DOM Elements
    // ========================================
    const el = {
        // Sidebar
        sidebar: document.getElementById('sidebar'),
        itemsList: document.getElementById('itemsList'),
        itemsCount: document.getElementById('itemsCount'),
        newItemBtn: document.getElementById('newItemBtn'),
        exportAllBtn: document.getElementById('exportAllBtn'),
        mobileMenuBtn: document.getElementById('mobileMenuBtn'),

        // Steps
        stepDots: document.querySelectorAll('.step-dot'),
        wizardSteps: document.querySelectorAll('.wizard-step'),

        // Navigation
        prevBtn: document.getElementById('prevBtn'),
        nextBtn: document.getElementById('nextBtn'),
        saveItemBtn: document.getElementById('saveItemBtn'),

        // Form
        itemName: document.getElementById('itemName'),
        itemType: document.getElementById('itemType'),
        itemRarity: document.getElementById('itemRarity'),
        requiresAttunement: document.getElementById('requiresAttunement'),
        itemDescription: document.getElementById('itemDescription'),
        hasActivePower: document.getElementById('hasActivePower'),
        powersSection: document.getElementById('powersSection'),
        powerDescription: document.getElementById('powerDescription'),
        powerEffect: document.getElementById('powerEffect'),
        powerDamage: document.getElementById('powerDamage'),
        powerRecharge: document.getElementById('powerRecharge'),

        // Image
        imageUploadZone: document.getElementById('imageUploadZone'),
        imageInput: document.getElementById('imageInput'),
        uploadPlaceholder: document.getElementById('uploadPlaceholder'),
        imagePreview: document.getElementById('imagePreview'),
        previewImg: document.getElementById('previewImg'),
        removeImage: document.getElementById('removeImage'),

        // Card preview
        cardContainer: document.getElementById('cardContainer'),
        cardFront: document.getElementById('cardFront'),
        cardBack: document.getElementById('cardBack'),
        cardName: document.getElementById('cardName'),
        cardTitle: document.getElementById('cardTitle'),
        cardType: document.getElementById('cardType'),
        cardRarityBadge: document.getElementById('cardRarityBadge'),
        attunementBadge: document.getElementById('attunementBadge'),
        cardDescription: document.getElementById('cardDescription'),
        cardPowersSection: document.getElementById('cardPowersSection'),
        cardPowerDescription: document.getElementById('cardPowerDescription'),
        cardEffect: document.getElementById('cardEffect'),
        cardDamage: document.getElementById('cardDamage'),
        cardRecharge: document.getElementById('cardRecharge'),
        cardEffectStat: document.getElementById('cardEffectStat'),
        cardDamageStat: document.getElementById('cardDamageStat'),
        cardRechargeStat: document.getElementById('cardRechargeStat'),
        cardImage: document.getElementById('cardImage'),
        cardImagePlaceholder: document.getElementById('cardImagePlaceholder'),
        flipCardBtn: document.getElementById('flipCardBtn'),

        // Modal
        exportModal: document.getElementById('exportModal'),
        cancelExport: document.getElementById('cancelExport'),
        confirmExport: document.getElementById('confirmExport')
    };

    // ========================================
    // Sidebar / Items List
    // ========================================
    function renderItemsList() {
        el.itemsList.innerHTML = '';

        state.items.forEach(item => {
            const li = document.createElement('li');
            li.className = 'item-entry' + (item.id === state.currentItemId ? ' active' : '');
            li.dataset.id = item.id;

            li.innerHTML = `
                <span class="item-color" style="background: ${rarityColors[item.rarity] || rarityColors.comune}"></span>
                <span class="item-name">${item.name || 'Senza nome'}</span>
                <span class="item-type">${item.type || ''}</span>
                <button class="btn-delete" title="Elimina">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                </button>
            `;

            li.addEventListener('click', (e) => {
                if (!e.target.closest('.btn-delete')) {
                    selectItem(item.id);
                }
            });

            li.querySelector('.btn-delete').addEventListener('click', (e) => {
                e.stopPropagation();
                deleteItem(item.id);
            });

            el.itemsList.appendChild(li);
        });

        el.itemsCount.textContent = state.items.length;
        el.exportAllBtn.disabled = state.items.length === 0;
    }

    function selectItem(id) {
        // Save current item first
        if (state.currentItemId) {
            saveCurrentToState();
        }

        state.currentItemId = id;
        const item = state.items.find(i => i.id === id);

        if (item) {
            loadItemToForm(item);
            state.imageData = item.imageData;
        }

        renderItemsList();
        goToStep(1);
        updateCardPreview();
    }

    function deleteItem(id) {
        state.items = state.items.filter(i => i.id !== id);

        if (state.currentItemId === id) {
            if (state.items.length > 0) {
                selectItem(state.items[0].id);
            } else {
                createNewItem();
            }
        }

        renderItemsList();
    }

    function createNewItem() {
        // Save current first
        if (state.currentItemId) {
            saveCurrentToState();
        }

        const newItem = emptyFormData();
        state.items.push(newItem);
        state.currentItemId = newItem.id;
        state.imageData = null;

        clearForm();
        renderItemsList();
        goToStep(1);
        updateCardPreview();
    }

    function saveCurrentToState() {
        const item = state.items.find(i => i.id === state.currentItemId);
        if (item) {
            Object.assign(item, collectFormData());
            item.imageData = state.imageData;
        }
    }

    // ========================================
    // Form
    // ========================================
    function collectFormData() {
        return {
            id: state.currentItemId,
            name: el.itemName.value.trim(),
            type: el.itemType.value,
            rarity: el.itemRarity.value,
            requiresAttunement: el.requiresAttunement.checked,
            description: el.itemDescription.value.trim(),
            hasActivePower: el.hasActivePower.checked,
            powerDescription: el.powerDescription.value.trim(),
            powerEffect: el.powerEffect.value.trim(),
            powerDamage: el.powerDamage.value.trim(),
            powerRecharge: el.powerRecharge.value.trim(),
            imageData: state.imageData
        };
    }

    function loadItemToForm(item) {
        el.itemName.value = item.name || '';
        el.itemType.value = item.type || '';
        el.itemRarity.value = item.rarity || 'comune';
        el.requiresAttunement.checked = item.requiresAttunement || false;
        el.itemDescription.value = item.description || '';
        el.hasActivePower.checked = item.hasActivePower || false;
        el.powerDescription.value = item.powerDescription || '';
        el.powerEffect.value = item.powerEffect || '';
        el.powerDamage.value = item.powerDamage || '';
        el.powerRecharge.value = item.powerRecharge || '';

        // Powers section visibility
        if (item.hasActivePower) {
            el.powersSection.classList.add('visible');
        } else {
            el.powersSection.classList.remove('visible');
        }

        // Image
        if (item.imageData) {
            el.previewImg.src = item.imageData;
            el.uploadPlaceholder.style.display = 'none';
            el.imagePreview.classList.add('visible');
        } else {
            el.previewImg.src = '';
            el.uploadPlaceholder.style.display = '';
            el.imagePreview.classList.remove('visible');
        }
    }

    function clearForm() {
        el.itemName.value = '';
        el.itemType.value = '';
        el.itemRarity.value = 'comune';
        el.requiresAttunement.checked = false;
        el.itemDescription.value = '';
        el.hasActivePower.checked = false;
        el.powersSection.classList.remove('visible');
        el.powerDescription.value = '';
        el.powerEffect.value = '';
        el.powerDamage.value = '';
        el.powerRecharge.value = '';
        el.previewImg.src = '';
        el.uploadPlaceholder.style.display = '';
        el.imagePreview.classList.remove('visible');
        el.imageInput.value = '';
    }

    // ========================================
    // Wizard Navigation
    // ========================================
    function goToStep(step) {
        if (step < 1 || step > state.totalSteps) return;
        state.currentStep = step;

        el.wizardSteps.forEach(s => {
            s.classList.toggle('active', parseInt(s.dataset.step) === step);
        });

        el.stepDots.forEach((dot, i) => {
            dot.classList.remove('active', 'completed');
            if (i + 1 === step) {
                dot.classList.add('active');
            } else if (i + 1 < step) {
                dot.classList.add('completed');
            }
        });

        el.prevBtn.disabled = step === 1;

        if (step === state.totalSteps) {
            el.nextBtn.classList.add('hidden');
            el.saveItemBtn.classList.remove('hidden');
        } else {
            el.nextBtn.classList.remove('hidden');
            el.saveItemBtn.classList.add('hidden');
        }
    }

    // ========================================
    // Card Preview
    // ========================================
    function updateCardPreview() {
        const data = collectFormData();

        const displayName = data.name || 'Nome Oggetto';
        el.cardName.textContent = displayName;
        el.cardTitle.textContent = displayName;
        el.cardType.textContent = data.type || 'Tipo';

        const rarityLabel = rarityLabels[data.rarity] || 'Comune';
        el.cardRarityBadge.textContent = rarityLabel;
        el.cardRarityBadge.dataset.rarity = data.rarity;

        el.cardFront.dataset.rarity = data.rarity;
        el.cardBack.dataset.rarity = data.rarity;

        if (data.requiresAttunement) {
            el.attunementBadge.classList.add('visible');
        } else {
            el.attunementBadge.classList.remove('visible');
        }

        el.cardDescription.textContent = data.description || 'Descrizione...';

        if (data.hasActivePower) {
            el.cardPowersSection.classList.remove('hidden');
            el.cardPowerDescription.textContent = data.powerDescription || '';

            el.cardEffect.textContent = data.powerEffect;
            el.cardEffectStat.style.display = data.powerEffect ? '' : 'none';

            el.cardDamage.textContent = data.powerDamage;
            el.cardDamageStat.style.display = data.powerDamage ? '' : 'none';

            el.cardRecharge.textContent = data.powerRecharge;
            el.cardRechargeStat.style.display = data.powerRecharge ? '' : 'none';
        } else {
            el.cardPowersSection.classList.add('hidden');
        }

        if (state.imageData) {
            el.cardImage.src = state.imageData;
            el.cardImage.classList.remove('hidden');
            el.cardImagePlaceholder.style.display = 'none';
        } else {
            el.cardImage.classList.add('hidden');
            el.cardImagePlaceholder.style.display = '';
        }
    }

    // ========================================
    // Image Upload
    // ========================================
    function handleImageUpload(file) {
        if (!file || !file.type.startsWith('image/')) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            state.imageData = e.target.result;
            el.previewImg.src = state.imageData;
            el.uploadPlaceholder.style.display = 'none';
            el.imagePreview.classList.add('visible');
            updateCardPreview();
        };
        reader.readAsDataURL(file);
    }

    function removeImage() {
        state.imageData = null;
        el.previewImg.src = '';
        el.uploadPlaceholder.style.display = '';
        el.imagePreview.classList.remove('visible');
        el.imageInput.value = '';
        updateCardPreview();
    }

    // ========================================
    // PDF Export
    // ========================================
    function showExportModal() {
        el.exportModal.classList.remove('hidden');
    }

    function hideExportModal() {
        el.exportModal.classList.add('hidden');
    }

    async function exportPDF() {
        const layout = document.querySelector('input[name="pdfLayout"]:checked').value;
        const cardsPerPage = parseInt(layout);

        hideExportModal();

        // Save current item
        saveCurrentToState();

        if (state.items.length === 0) {
            alert('Nessun oggetto da esportare.');
            return;
        }

        el.exportAllBtn.disabled = true;
        el.exportAllBtn.innerHTML = `
            <svg class="spinning" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83"/>
            </svg>
            Generazione...
        `;

        try {
            const { jsPDF } = window.jspdf;

            // Card dimensions in mm (poker size)
            const cardW = 63.5;
            const cardH = 88.9;
            const margin = 10;

            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();

            // Capture all cards
            const cardImages = [];

            for (const item of state.items) {
                // Load item to preview
                loadItemToForm(item);
                state.imageData = item.imageData;
                updateCardPreview();

                // Wait for render
                await new Promise(r => setTimeout(r, 100));

                // Reset flip
                el.cardContainer.classList.remove('flipped');
                await new Promise(r => setTimeout(r, 100));

                // Capture front
                const frontCanvas = await html2canvas(el.cardFront, {
                    scale: 2,
                    backgroundColor: null,
                    useCORS: true
                });

                // Flip and capture back
                el.cardContainer.classList.add('flipped');
                await new Promise(r => setTimeout(r, 400));

                const backCanvas = await html2canvas(el.cardBack, {
                    scale: 2,
                    backgroundColor: null,
                    useCORS: true
                });

                cardImages.push({
                    name: item.name || 'Oggetto',
                    front: frontCanvas.toDataURL('image/png'),
                    back: backCanvas.toDataURL('image/png')
                });
            }

            // Reset to current item
            const currentItem = state.items.find(i => i.id === state.currentItemId);
            if (currentItem) {
                loadItemToForm(currentItem);
                state.imageData = currentItem.imageData;
                updateCardPreview();
            }
            el.cardContainer.classList.remove('flipped');

            // Generate PDF based on layout
            if (cardsPerPage === 1) {
                // 1 card per page (centered)
                const x = (pageW - cardW) / 2;
                const y = (pageH - cardH) / 2;

                cardImages.forEach((card, idx) => {
                    if (idx > 0) pdf.addPage();
                    pdf.setFontSize(10);
                    pdf.text(`${card.name} - Fronte`, pageW / 2, margin, { align: 'center' });
                    pdf.addImage(card.front, 'PNG', x, y - 10, cardW, cardH);

                    pdf.addPage();
                    pdf.text(`${card.name} - Retro`, pageW / 2, margin, { align: 'center' });
                    pdf.addImage(card.back, 'PNG', x, y - 10, cardW, cardH);
                });

            } else if (cardsPerPage === 2) {
                // 2 cards per page (side by side)
                const gap = 10;
                const totalW = cardW * 2 + gap;
                const startX = (pageW - totalW) / 2;
                const y = (pageH - cardH) / 2;

                // Front pages
                for (let i = 0; i < cardImages.length; i += 2) {
                    if (i > 0) pdf.addPage();
                    pdf.setFontSize(8);
                    pdf.text('FRONTE', pageW / 2, margin, { align: 'center' });

                    pdf.addImage(cardImages[i].front, 'PNG', startX, y, cardW, cardH);
                    if (cardImages[i + 1]) {
                        pdf.addImage(cardImages[i + 1].front, 'PNG', startX + cardW + gap, y, cardW, cardH);
                    }
                }

                // Back pages
                for (let i = 0; i < cardImages.length; i += 2) {
                    pdf.addPage();
                    pdf.setFontSize(8);
                    pdf.text('RETRO', pageW / 2, margin, { align: 'center' });

                    // Mirror order for double-sided printing
                    if (cardImages[i + 1]) {
                        pdf.addImage(cardImages[i + 1].back, 'PNG', startX, y, cardW, cardH);
                    }
                    pdf.addImage(cardImages[i].back, 'PNG', startX + cardW + gap, y, cardW, cardH);
                }

            } else if (cardsPerPage === 4) {
                // 4 cards per page (2x2 grid)
                const gap = 8;
                const totalW = cardW * 2 + gap;
                const totalH = cardH * 2 + gap;
                const startX = (pageW - totalW) / 2;
                const startY = (pageH - totalH) / 2;

                const positions = [
                    [startX, startY],
                    [startX + cardW + gap, startY],
                    [startX, startY + cardH + gap],
                    [startX + cardW + gap, startY + cardH + gap]
                ];

                // Front pages
                for (let i = 0; i < cardImages.length; i += 4) {
                    if (i > 0) pdf.addPage();
                    pdf.setFontSize(8);
                    pdf.text('FRONTE', pageW / 2, margin - 2, { align: 'center' });

                    for (let j = 0; j < 4 && cardImages[i + j]; j++) {
                        pdf.addImage(cardImages[i + j].front, 'PNG', positions[j][0], positions[j][1], cardW, cardH);
                    }
                }

                // Back pages (mirrored for printing)
                const backPositions = [
                    [startX + cardW + gap, startY],
                    [startX, startY],
                    [startX + cardW + gap, startY + cardH + gap],
                    [startX, startY + cardH + gap]
                ];

                for (let i = 0; i < cardImages.length; i += 4) {
                    pdf.addPage();
                    pdf.setFontSize(8);
                    pdf.text('RETRO', pageW / 2, margin - 2, { align: 'center' });

                    for (let j = 0; j < 4 && cardImages[i + j]; j++) {
                        pdf.addImage(cardImages[i + j].back, 'PNG', backPositions[j][0], backPositions[j][1], cardW, cardH);
                    }
                }
            }

            pdf.save('oggetti_magici.pdf');

        } catch (err) {
            console.error('PDF export error:', err);
            alert('Errore durante la generazione del PDF.');
        } finally {
            el.exportAllBtn.disabled = state.items.length === 0;
            el.exportAllBtn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                </svg>
                Esporta PDF
            `;
        }
    }

    // ========================================
    // Event Listeners
    // ========================================

    // Sidebar
    el.newItemBtn.addEventListener('click', createNewItem);
    el.exportAllBtn.addEventListener('click', showExportModal);

    // Mobile menu
    el.mobileMenuBtn.addEventListener('click', () => {
        el.sidebar.classList.toggle('open');
    });

    // Close sidebar on outside click (mobile)
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 900 &&
            !el.sidebar.contains(e.target) &&
            !el.mobileMenuBtn.contains(e.target)) {
            el.sidebar.classList.remove('open');
        }
    });

    // Navigation
    el.nextBtn.addEventListener('click', () => {
        if (state.currentStep < state.totalSteps) {
            goToStep(state.currentStep + 1);
        }
    });

    el.prevBtn.addEventListener('click', () => {
        if (state.currentStep > 1) {
            goToStep(state.currentStep - 1);
        }
    });

    el.saveItemBtn.addEventListener('click', () => {
        saveCurrentToState();
        renderItemsList();
        goToStep(1);
    });

    // Step dots
    el.stepDots.forEach(dot => {
        dot.addEventListener('click', () => {
            goToStep(parseInt(dot.dataset.step));
        });
    });

    // Powers toggle
    el.hasActivePower.addEventListener('change', () => {
        el.powersSection.classList.toggle('visible', el.hasActivePower.checked);
        updateCardPreview();
    });

    // Image upload
    el.imageUploadZone.addEventListener('click', (e) => {
        if (!e.target.closest('.btn-remove')) {
            el.imageInput.click();
        }
    });

    el.imageInput.addEventListener('change', (e) => {
        if (e.target.files[0]) handleImageUpload(e.target.files[0]);
    });

    el.imageUploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        el.imageUploadZone.classList.add('dragover');
    });

    el.imageUploadZone.addEventListener('dragleave', () => {
        el.imageUploadZone.classList.remove('dragover');
    });

    el.imageUploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        el.imageUploadZone.classList.remove('dragover');
        if (e.dataTransfer.files[0]) handleImageUpload(e.dataTransfer.files[0]);
    });

    el.removeImage.addEventListener('click', (e) => {
        e.stopPropagation();
        removeImage();
    });

    // Card flip
    el.cardContainer.addEventListener('click', () => {
        el.cardContainer.classList.toggle('flipped');
    });

    el.flipCardBtn.addEventListener('click', () => {
        el.cardContainer.classList.toggle('flipped');
    });

    // Real-time preview
    const formInputs = [
        el.itemName, el.itemType, el.itemRarity, el.requiresAttunement,
        el.itemDescription, el.hasActivePower, el.powerDescription,
        el.powerEffect, el.powerDamage, el.powerRecharge
    ];

    formInputs.forEach(input => {
        if (input) {
            input.addEventListener('input', updateCardPreview);
            input.addEventListener('change', updateCardPreview);
        }
    });

    // Export modal
    el.cancelExport.addEventListener('click', hideExportModal);
    el.confirmExport.addEventListener('click', exportPDF);
    el.exportModal.querySelector('.modal-backdrop').addEventListener('click', hideExportModal);

    // ========================================
    // Initialize
    // ========================================
    createNewItem();
});
