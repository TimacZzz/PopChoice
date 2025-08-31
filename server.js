import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

// Set up the local server
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// OpenAI client
const openai = new OpenAI();

// Supabase client
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_API_KEY
);


app.post("/movies-recommendation", async (req, res) => {
    const { favoriteMovie, movieGenre, mood, famousPerson } = req.body;
    const input = `${favoriteMovie}\n${movieGenre}\n${mood}\n${famousPerson}`;
    try {
        const embedding = await createEmbedding(input);
        const data = await findNearestMatch(embedding);
        const movieName = await generateMovieName(data);
        const movieOutput = await generateResponse(input, movieName);

        res.json({
            movieName: movieName,
            movieIntro: movieOutput
        })
    } catch (err) {
        console.error(err);
        res.status(500).json({ recommendation: "Error occurred" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

async function createEmbedding(input){
    try{
        const embedding = await openai.embeddings.create({
            model: "text-embedding-3-small",
            input: input,
            encoding_format: "float"
        });
        return embedding.data[0].embedding;
    }
    catch(error){
        console.error("Error in creating embedding using the OpenAI API");
        throw error;
    }
}

async function findNearestMatch(embedding){
    try {
        const { data, error } = await supabase.rpc("match_movies", {
            query_embedding: embedding,
            match_threshold: 0.0,
            match_count: 1
        });

    if (error) {
        console.error("Supabase RPC error:", error);
        throw error;
    }

    if (!data || data.length === 0) {
        return "No match found";
    }

    return data[0].content;

    } catch (error) {
        console.error(error);
        throw error;
    }
}

async function generateMovieName(data){
    const messages = [
        {
            role: 'system',
            content: `The input will be a segment of movie introduction.
                        Please generate a response in the following format: "MOVIE_NAME: (YEAR_RELEASED)"
                        If you are unsure and cannot identify the movie, say, "Sorry, I don't know the answer."
                        Please do not make up a movie name.` 
        },
        {
            role: 'user',
            content: data
        }
    ]

    try{
        const response = await openai.responses.create({
                model: "gpt-5",
                input: messages
        });

        return response.output_text;
    }
    catch (error){
        console.error("Error in generating the name of the movie by the Open AI API")
        throw error;
    }
}

async function generateResponse(input, movieName){
    const messages = [
        {
            role: 'system',
            content: `You are an enthusiastic movie expert who loves recommending movies to people. 
                        You will be given two pieces of information - a movie name and the user's input
                        Your main job is to formulate a short answer around 30 words to introduce the movie.
                        Please do not include the name of the movie in your response.
                        If you are unsure and cannot find the answer in the context, say, "Sorry, I don't know the answer." 
                        Please do not make up the answer.` 
        },
        {
            role: 'user',
            content: `User input: ${input}, The movie: ${movieName}` 
        }
    ];

    try{
        const response = await openai.responses.create({
            model: "gpt-5",
            input: messages
        });
    
        return response.output_text;
    }
    catch (error){
        console.error("Error in generating response by the Open AI API");
        throw error;
    }
}