const input = document.querySelector('#input');
const chatContainer = document.querySelector('#chat-container');
const askbtn = document.querySelector('#ask');

const threadID = Date.now().toString(36) + Math.random().toString(36).substring(2,8); //creating unique id when page loads

console.log('input');

input?.addEventListener('keyup', handleEnter);
askbtn?.addEventListener('click', handleAsk);

//Thinking feature when user asks question or anything to the chatbot
const loading = document.createElement('div');
loading.className = 'my-6 animate-pulse'
loading.textContent = 'Thinking....'


async function generate(text) {
    // 2. send it to LLM
    // 3. Append response to UI
    
    // 1. append message to UI
    const msg = document.createElement('div'); //dynamically div class created
    msg.className = `my-6 bg-neutral-800 p-3 rounded-xl ml-auto max-w-fit`;
    msg.textContent = text;
    chatContainer?.appendChild(msg);
    input.value = '';

    chatContainer?.appendChild(loading);

  const assistantMessage =  await callServer(text);
    const assistantMsgElem = document.createElement('div'); //dynamically div class created
    assistantMsgElem.className = `max-w-fit`;
    assistantMsgElem.textContent = assistantMessage;

    //loading is removed here
    loading.remove();
    chatContainer?.appendChild(assistantMsgElem);
    input.value = '';
  console.log('Assistant Message:', assistantMessage);
}

async function callServer(inputText) {
    const response = await fetch ('http://localhost:3001/chat', {
        method: "POST",
        headers: {
            'content-type': 'application/json'
        },
        body: JSON.stringify({threadID: threadID, message: inputText}),
 });
 if (!response.ok){
    throw new Error("Error generating the response.")
 }
 const result = await response.json()
 return result.message;
}

async function handleAsk(e) {
    const text = input?.value.trim();

    if (!text) {
        return;
    }
    await generate(text);

};
async function handleEnter(e) {
    if (e.key === 'Enter') {
        const text = input?.value.trim();
        console.log(text);
        if (!text) {
            return;
        }
       await generate(text);


    }

}




