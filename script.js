document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('quiz-generator-form');
    const resultsDiv = document.getElementById('results');

    // VARIÁVEIS DE ESTADO GLOBAIS
    let generatedQuestions = []; 
    let isNarratorActive = false;
    let synth = window.speechSynthesis;
    let lastSpokenElement = null;

    // 🚨 ATENÇÃO: SUBSTITUA ESTE VALOR PELA SUA CHAVE REAL DA API GEMINI
    // ⚠️ RISCO DE SEGURANÇA: Esta chave estará visível no navegador.
    const API_KEY = "AIzaSyDJbO7Zl7z4zWGxZ3bvWkCxDMpdnGeEqZY"; 
    const MODEL_NAME = 'gemini-2.5-flash'; // Modelo robusto e eficiente
    const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${API_KEY}`;


    // Definição do Esquema JSON (mantido)
    const jsonSchema = {
        type: "object",
        properties: {
            recursoGerado: {
                type: "array",
                description: "Array contendo as questões geradas, formatado de acordo com o pedido do utilizador.",
                items: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        tipo: { type: "string", description: "O tipo de questão gerada (ex: multipleOptions, fillTheBlank, trueFalse)." },
                        pergunta: { type: "string", description: "O texto da pergunta, relacionado com o tema do utilizador." },
                        respostaCorreta: { type: "string", description: "A resposta correta." },
                        
                        opcoes: { 
                            type: "array", 
                            description: "Lista de opções para escolha múltipla (se aplicável, incluindo a resposta correta). Para 'trueFalse' deve ser ['Verdadeiro', 'Falso'].",
                            items: {
                                type: "string" 
                            }
                        }, 
                        
                        recurso: { type: "string", description: "Descrição ou URL de recurso multimodal necessário (imagem/som/vídeo) (se aplicável)." },
                        sugestaoCorrecaoIA: { type: "string", description: "Sugestões de palavras-chave para correção de respostas abertas (se aplicável)." }
                    },
                    required: ["id", "tipo", "pergunta", "respostaCorreta"]
                }
            }
        }
    };

    /* =======================================
       NOVIDADE: DARK MODE e NARRADOR
       ======================================= */

    // 1. Lógica do Dark Mode
    document.getElementById('toggle-dark-mode').addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        const button = document.getElementById('toggle-dark-mode');
        button.textContent = isDark ? '💡 Desativar Modo Escuro' : '🌙 Ativar Modo Escuro';
    });

    // 2. Lógica do Narrador (Text-to-Speech)
    function speak(text, element) {
        if (synth.speaking && lastSpokenElement === element) {
            // Se já estiver a falar este elemento, ignora
            return; 
        }
        if (synth.speaking) {
            synth.cancel(); // Para a fala anterior
        }
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'pt-PT'; // Define o idioma para Português de Portugal

        synth.speak(utterance);
        lastSpokenElement = element;
    }

    function attachNarratorEvents(container) {
        // Elementos a narrar: labels, botões, h2/h3/h4 e parágrafos importantes
        const elementsToNarrate = container.querySelectorAll(
            'label, button, h2, h3, h4, p, input[type="text"], textarea, select'
        );

        elementsToNarrate.forEach(el => {
            el.addEventListener('mouseenter', function() {
                if (isNarratorActive) {
                    let text = el.textContent.trim();
                    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                        // Para inputs, lemos o placeholder ou a label associada
                        text = el.placeholder || el.labels[0]?.textContent || el.title || text;
                    } else if (el.tagName === 'SELECT') {
                        text = "Lista de opções. Selecione uma opção.";
                    }
                    if (text.length > 0) {
                        speak(text, el);
                    }
                }
            });
            el.addEventListener('mouseleave', function() {
                if (isNarratorActive && synth.speaking && lastSpokenElement === el) {
                    synth.cancel();
                    lastSpokenElement = null;
                }
            });
        });
    }

    document.getElementById('toggle-narrator').addEventListener('click', () => {
        isNarratorActive = !isNarratorActive;
        const button = document.getElementById('toggle-narrator');
        button.textContent = isNarratorActive ? '🔇 Desativar Narrador' : '🔊 Ativar Narrador';
        document.body.classList.toggle('narrator-active', isNarratorActive);
        
        if (synth.speaking) {
            synth.cancel();
            lastSpokenElement = null;
        }

        // Se ativado, liga os eventos em todo o container principal
        if (isNarratorActive) {
             attachNarratorEvents(document.querySelector('.container'));
             speak("Narrador ativado.", button);
        } else {
             speak("Narrador desativado.", button);
        }
    });

    // Anexa eventos do narrador ao carregar a página (para os elementos estáticos)
    attachNarratorEvents(document.querySelector('.container'));


    /* =======================================
       Lógica de Geração do Quiz (EXISTENTE)
       ======================================= */
    form.addEventListener('submit', function(event) {
        // ... (o código existente para a submissão do formulário de geração continua aqui)
        
        event.preventDefault(); 

        const quizTopic = document.getElementById('quizTopic').value.trim();
        const selectedQuestionTypes = Array.from(document.querySelectorAll('input[name="questionType"]:checked')).map(checkbox => checkbox.value);
        const difficulty = document.getElementById('difficulty').value;
        const numQuestions = parseInt(document.getElementById('numQuestions').value);

        if (API_KEY === "SUA_CHAVE_DE_API_AQUI") {
             resultsDiv.innerHTML = `<p class="error">🚨 ERRO: Por favor, insira a sua chave da API Gemini no ficheiro script.js.</p>`;
             return;
        }

        if (!quizTopic || selectedQuestionTypes.length === 0 || !difficulty || isNaN(numQuestions)) {
            resultsDiv.innerHTML = `<p class="error">⚠️ Por favor, preencha todos os campos corretamente.</p>`;
            return;
        }

        const quizConfig = {
            temaBase: quizTopic,
            tiposDePerguntas: selectedQuestionTypes,
            dificuldade: difficulty,
            numeroDeQuestoes: numQuestions
        };

        resultsDiv.innerHTML = `<p class="loading">⏳ A gerar o quiz com a API Gemini sobre: <strong>${quizTopic}</strong>... Aguarde (pode demorar alguns segundos).</p>`;

        // 1. CONSTRUÇÃO DO PROMPT E PAYLOAD
        const typeDescriptions = {
            "multipleOptions": "perguntas de escolha múltipla com 3 a 5 opções",
            "trueFalse": "Perguntas de Verdadeiro ou Falso (usar as opções 'Verdadeiro' e 'Falso' e uma delas como 'respostaCorreta').", 
            // REMOVIDO: "mediaSupport": "perguntas que requerem um ficheiro multimédia (imagem/som/vídeo) como suporte, incluindo no campo 'recurso' a descrição do que deve ser apresentado.",
            "associationGames": "jogos de associação palavra-imagem/conceito-definição",
            "fillTheBlank": "perguntas 'fill the blank' com junção de palavras (Texto Incompleto)",
            "aiOpenResponse": "perguntas de resposta aberta curta com sugestão de correção por IA (usar o campo 'sugestaoCorrecaoIA').",
            // REMOVIDO: "simpleAutoCorrection": "perguntas com feedback simples Certo/Errado"
        };
        
        const selectedTypesText = quizConfig.tiposDePerguntas.map(val => typeDescriptions[val] || val).join(', ');

        const prompt = `
            Gera um recurso educativo digital com exatamente ${quizConfig.numeroDeQuestoes} questões sobre o tema: "${quizConfig.temaBase}". 
            O nível de dificuldade é para o grau de ensino: ${quizConfig.dificuldade}. 
            As questões devem misturar os seguintes tipos: ${selectedTypesText}.
            É crucial que as questões sejam formatadas **exclusivamente** como um array JSON que adere ao esquema, sem qualquer texto adicional antes ou depois do JSON.
        `;

        const payload = {
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { 
                responseMimeType: 'application/json',
                responseSchema: jsonSchema
            }
        };

        // 2. CHAMADA AO ENDPOINT DA API GEMINI
        fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        })
        .then(response => {
            if (!response.ok) {
                // Tenta ler o erro do corpo da resposta, se possível
                return response.json().then(err => { throw new Error(`Erro API: ${err.error.message || response.statusText}`); });
            }
            return response.json();
        })
        .then(data => {
            // A resposta é um objeto do tipo {text: '{"recursoGerado": [...]}'}
            try {
                // O texto da resposta está em data.candidates[0].content.parts[0].text
                const quizData = JSON.parse(data.candidates[0].content.parts[0].text);
                
                if (quizData.recursoGerado && quizData.recursoGerado.length > 0) {
                    renderQuiz(quizData, quizConfig, prompt);
                } else {
                    resultsDiv.innerHTML = `<p class="error">Erro de Formato: A IA devolveu JSON vazio ou inválido. Tente mudar o tema ou a configuração.</p>`;
                }
            } catch (e) {
                console.error('Erro de parsing JSON ou estrutura inesperada:', e, data);
                resultsDiv.innerHTML = `<p class="error">Erro de Processamento: O formato da resposta da IA foi inesperado. Verifique a Consola.</p>`;
            }
        })
        .catch(error => {
            console.error('Erro de rede ou servidor:', error);
            resultsDiv.innerHTML = `<p class="error">❌ Falha na comunicação com a API: ${error.message}.</p>`;
        });
    });

    /**
     * Função para renderizar as questões geradas no ecrã.
     */
    function renderQuiz(data, config, prompt) {
        generatedQuestions = data.recursoGerado; 

        let questionsHTML = data.recursoGerado.map(q => {
            let optionsHTML = '';
            
            // As condições de renderização para multipleOptions e trueFalse foram mantidas
            if ((q.tipo === "multipleOptions" || q.tipo === "trueFalse") && q.opcoes) {
                optionsHTML = q.opcoes.map(opt => 
                    `<label class="quiz-option">
                        <input type="radio" name="q${q.id}" value="${opt.trim()}" required> 
                        <span>${opt}</span>
                    </label>`
                ).join('');
            } else if (q.tipo === "fillTheBlank") {
                optionsHTML = `<input type="text" name="q${q.id}" placeholder="Preencha a lacuna..." class="fill-input">`;
            } else if (q.tipo === "mediaSupport" && q.recurso) { // Embora removida do formulário, a lógica de renderização é mantida se a IA a gerar
                 optionsHTML = `<p style="color: #007bff; font-weight: bold;">[RECURSO MULTIMÉDIA NECESSÁRIO]: ${q.recurso}</p>`;
            } else if (q.tipo === "aiOpenResponse") {
                 optionsHTML = `<textarea name="q${q.id}" rows="3" placeholder="Insira a sua resposta curta aqui..."></textarea><p style="font-size: 0.8em; margin-top: 5px;">*Resposta verificável pela IA: ${q.sugestaoCorrecaoIA}</p>`;
            }
            
            return `
                <div class="question-item" id="q-item-${q.id}">
                    <h4>Q${q.id} (${q.tipo})</h4>
                    <p><strong>${q.pergunta}</strong></p>
                    <div class="question-options">${optionsHTML}</div>
                    <div class="feedback"></div> </div>
            `;
        }).join('');

        resultsDiv.innerHTML = `
            <h3>✅ Quiz Gerado com Sucesso!</h3>
            <p style="font-style: italic;">Tema: <strong>${config.temaBase}</strong> | Dificuldade: ${config.dificuldade.toUpperCase()}</p>
            <p>Foram geradas <strong style="color: #28a745;">${generatedQuestions.length}</strong> questões. Responda e Valide!</p>
            
            <form id="quiz-form">
                <div class="quiz-container">
                    ${questionsHTML}
                </div>
                
                <div id="quiz-summary" style="margin-top: 20px;"></div>
                
                <button type="submit" id="validate-quiz-btn">Validar Respostas e Obter Pontuação</button>
            </form>

            <button onclick='console.log("Prompt:", JSON.parse(this.dataset.prompt)); console.log("Dados Brutos (JSON):", JSON.parse(this.dataset.output));'
                    data-prompt='${JSON.stringify(prompt).replace(/'/g, "\\'")}'
                    data-output='${JSON.stringify(data.recursoGerado).replace(/'/g, "\\'")}'
                    class="debug-btn">Ver Prompt Utilizado e JSON Bruto (Consola)</button>
        `;
        
        // NOVIDADE: Anexa eventos do narrador aos elementos dinâmicos do quiz
        if (isNarratorActive) {
            attachNarratorEvents(document.getElementById('quiz-form'));
        }

        document.getElementById('quiz-form').addEventListener('submit', validateQuiz);
    }
    
    /**
     * Função de Validação e Submissão do Quiz (EXISTENTE)
     */
    function validateQuiz(event) {
        event.preventDefault(); 
        
        let score = 0;
        const totalQuestions = generatedQuestions.length;
        const quizForm = document.getElementById('quiz-form');
        
        generatedQuestions.forEach(q => {
            const questionItem = document.getElementById(`q-item-${q.id}`);
            const feedbackDiv = questionItem.querySelector('.feedback');
            
            questionItem.classList.remove('correct', 'incorrect', 'unanswered', 'neutral');
            feedbackDiv.innerHTML = '';
            questionItem.querySelectorAll('.quiz-option').forEach(opt => opt.classList.remove('is-correct', 'is-incorrect'));
            
            let userAnswer = null;
            let isCorrect = false;

            // Lógica de Validação para Escolha Múltipla/Verdadeiro ou Falso
            if (q.tipo === "multipleOptions" || q.tipo === "trueFalse") {
                const selectedInput = quizForm.querySelector(`input[name="q${q.id}"]:checked`); 
                
                if (selectedInput) {
                    userAnswer = selectedInput.value.trim();
                    const correctAnswer = q.respostaCorreta.trim();
                    isCorrect = (userAnswer === correctAnswer);
                }
            
            // Lógica de Validação para Preencher Espaços
            } else if (q.tipo === "fillTheBlank") {
                const fillInput = quizForm.querySelector(`input[name="q${q.id}"]`);
                if (fillInput && fillInput.value.trim() !== '') {
                    userAnswer = fillInput.value.trim();
                    const correctAnswer = q.respostaCorreta.trim();
                    isCorrect = (userAnswer.toLowerCase() === correctAnswer.toLowerCase());
                }
            
            // Tratamento de tipos não validados automaticamente
            } else {
                 questionItem.classList.add('neutral');
                 feedbackDiv.innerHTML = 'ℹ️ Questão de outro tipo. Não validada automaticamente.';
                 questionItem.querySelectorAll('input, textarea').forEach(input => input.disabled = true);
                 return; 
            }

            if (userAnswer !== null) {
                if (isCorrect) {
                    score++;
                    questionItem.classList.add('correct');
                    feedbackDiv.innerHTML = '✅ Certo!';
                } else {
                    questionItem.classList.add('incorrect');
                    feedbackDiv.innerHTML = `❌ Errado. A resposta correta é: <strong>${q.respostaCorreta}</strong>`;
                }
                
                questionItem.querySelectorAll('input, textarea').forEach(input => input.disabled = true);

                if (q.tipo === "multipleOptions" || q.tipo === "trueFalse") { 
                     questionItem.querySelectorAll('input[type="radio"]').forEach(input => {
                        if (input.value.trim() === q.respostaCorreta.trim()) {
                             input.parentElement.classList.add('is-correct');
                        }
                        if (!isCorrect && input.checked) {
                             input.parentElement.classList.add('is-incorrect');
                        }
                    });
                }

            } else {
                questionItem.classList.add('unanswered');
                feedbackDiv.innerHTML = `⚠️ Não respondido. A resposta correta é: <strong>${q.respostaCorreta}</strong>.`;
                questionItem.querySelectorAll('input, textarea').forEach(input => input.disabled = true);
            }
        });
        
        const summaryDiv = document.getElementById('quiz-summary');
        const percentage = totalQuestions > 0 ? ((score / totalQuestions) * 100).toFixed(0) : 0;
        
        summaryDiv.innerHTML = `
            <div class="quiz-summary-card">
                <h3>Pontuação Final</h3>
                <p>Acertos: <strong>${score}</strong> de ${totalQuestions}</p>
                <p>Percentagem: <strong>${percentage}%</strong></p>
                ${percentage >= 50 ? '<p class="pass">Parabéns! Nível de proficiência atingido.</p>' : '<p class="fail">Reveja a matéria e tente novamente.</p>'}
                <button id="restart-btn" onclick="window.location.reload();">Reiniciar e Gerar Novo Quiz</button>
            </div>
        `;

        document.getElementById('validate-quiz-btn').disabled = true;
        
        summaryDiv.scrollIntoView({ behavior: 'smooth' });
    }

});