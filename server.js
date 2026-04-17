import express from 'express';
import cors from 'cors';
import { generate } from './chatbot.js';

const app = express();
const port = 3001;
app.use(cors());
app.use(express.json());
app.get('/', (req, res) => {
    res.send('Welcome to ChatDPT!')
});
app.post('/chat', async (req, res) => {
    const { message, threadID } = req.body;
    //todo: validate above fields
    if (!message || !threadID) {
        res.status(400).json({ message: 'All fields are required!' });
        return;
    }
    console.log('Message', message);
    const result = await generate(message, threadID); //final result of LLM
    res.json({ message: result });
});
app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
});
