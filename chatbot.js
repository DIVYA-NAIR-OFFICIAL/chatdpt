import readline from 'node:readline/promises'
import OpenAI from "openai";
import { tavily } from "@tavily/core";
import { z } from "zod";
import NodeCache from 'node-cache';

const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });
const groq = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1",
});

const cache = new NodeCache({ stdTTL: 60 * 60 * 24 }); //after 24 hours data will be cleared
export async function generate(userMessage, threadID) {
    const baseMessages = [
        {
            role: 'system',
            content: `You are a smart personal assistant.
            If you know the answer to a question, answer it directly in plain English.
            If the answer requires real-time, local, or up to date information, or if you don't know thw answer, use the available tools to find it.
            You have access to the following tool:
            webSearch(query: string): Use this to search the internet for current or unknown information
            Decide when to use your own knowledge and when to use the tool.
            Do not mention the tool unless needed.
            
            Example:
            Q: What is the capital of France?
            A: The capital of France is Paris
            
            Q: What's the weather in mumbai right now?
            A:(use the search tool to find the latest weather)
            
            Q: Who is the Prime Minister of India?
            A: The current Prime Minister of India is Narendra Modi
            
            Q: Tell me the latest IT news?
            A: (use the search tool to get the latest news)

            current date and time: ${new Date().toUTCString()}`


            // content: `You are a smart personal assistant who answers the asked questions.
            // //                 You have access to following tools.
            // //                 1. SearchWeb({query}):({string}) earch the latest information and real time data on the internet
            // //                 Rules:
            // // - Answer simple questions directly.
            // // - Use webSearch ONLY for real-time info like weather, news.
            // //                 current date and time: ${new Date().toUTCString()}`,
        },

        // {
        //     role: 'user',
        //     //content: 'When was iphone 16 launched?'
        //     content: 'What is the current weather in chemnitz?'
        //     // content: 'Hi'
        // }
    ];

    const messages = cache.get(threadID) ?? baseMessages; // get cache
    messages.push({
        role: 'user',
        content: userMessage,
    });
    const MAX_RETRIES = 10; // 10 times function called after that stop
    let count = 0
    while (true) {
        if (count > MAX_RETRIES) {
            return 'I could not find the result, please try again.';
        }
        count++; //increasing count to 1

        const completion = await groq.chat.completions.create({
            temperature: 0,
            model: "llama-3.3-70b-versatile",
            messages: messages,

            tools: [
                {
                    "type": "function",
                    "function": {
                        "name": "webSearch",
                        "description": "Search the latest information and real time data on the internet",
                        "parameters": {
                            // JSON Schema object
                            "type": "object",
                            "properties": {
                                "query": {
                                    "type": "string",
                                    "description": "The search query to perform search on"
                                },
                            },
                            "required": ["query"]
                        }
                    }
                }
            ],
            tool_choice: 'auto',
        });

        messages.push(completion.choices[0].message)

        const toolCalls = completion.choices[0].message.tool_calls
        if (!toolCalls) {

            //here we end the chatbot response
            //pushing all messages into cache
            cache.set(threadID, messages);
            console.log(JSON.stringify(cache.data));
            return completion.choices[0].message.content;
        }

        for (const tool of toolCalls) {
            //console.log('tool:', tool);
            const functionName = tool.function.name;
            const functionParams = tool.function.arguments;

            if (functionName === 'webSearch') {
                const toolResult = await webSearch(JSON.parse(functionParams));
                //console.log('Tool result:', toolResult);
                messages.push({
                    tool_call_id: tool.id,
                    role: 'tool',
                    name: functionName,
                    content: toolResult,

                });
            }

        }
        //console.log(completion.choices[0].message.tool_calls);
        //console.log(completion.choices[0].message.content);
        // console.log(JSON.stringify(completion2.choices[0].message, null, 2));
    }

}

async function webSearch({ query }) {
    console.log('calling web search')
    const response = await tvly.search(query);
    // console.log('Response', response)
    const finalResult = response.results.map(result => result.content).join('\n\n');
    // console.log('finalResult', finalResult);
    // return 'iphone was launched on 20 september 2024';
    return finalResult;
}