// Run the following code once to convert data into vector embeddings and store them in Supabase
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { readFile } from 'fs/promises';

// Setting up the variable objects
const openai = new OpenAI();
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_API_KEY
)

// Split the data in the document into reasonable chunks and output them as an array
async function splitDocument(document){
    const text = await readFile(document, "utf-8");
    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 250,
        chunkOverlap: 25
    });
    const output = await splitter.createDocuments([text]);
    return output;
}

// Convert an array into vector embeddings and store them in Supabase table
async function createAndStoreEmbeddings(){
    const data = await splitDocument("../data/movies.txt");
    const embeddingsArr = await Promise.all(
        data.map( async (textChunk) => {
            const embedding = await openai.embeddings.create({
                model: "text-embedding-3-small",
                input: textChunk.pageContent,
                encoding_format: "float"
            });
    
            return {
                content: textChunk.pageContent,
                embedding: embedding.data[0].embedding
            }
        })
    )

    await supabase.from('movies').insert(embeddingsArr); 
    console.log("Embeddings are successfully created and stored in supabase");
}

createAndStoreEmbeddings();

