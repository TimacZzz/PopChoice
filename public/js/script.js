const survey = document.getElementById("survey");
const header = document.querySelector("header");
const recommendationContainer = document.getElementById("recommendation-container");
const loadingContainer = document.getElementById("loading-container");

survey.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Gather the input/textarea elements from the user
    const favoriteMovie = document.getElementById("favorite-movie");
    const famousPerson = document.getElementById("famous-person");
    const radios = document.querySelectorAll("input[type='radio']:checked")
    
    // Construct a payload object
    const payload = {
        favoriteMovie: `User's favorite movie is: ${favoriteMovie.value}`,
        movieGenre: `User would like to watch movies in genre: ${radios[0].value}`,
        mood: `User is in mood for ${radios[1].value} movies`,
        famousPerson: `User would love to be stranded on an island with: ${famousPerson}`
    };

    // Clear the textarea elements and hide the form and make the loading container visible
    survey.reset();
    survey.classList.toggle("hidden");
    loadingContainer.classList.toggle("hidden");

    // Wait on the response from open ai api
    const response = await fetch("/movies-recommendation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });
    const movieObj = await response.json();

    // Remove the last word which is the "Year Released" part from the movieName
    const movieNameArr = movieObj.movieName.split(" ");
    movieNameArr.pop();
    const newMovieName = movieNameArr.join(" ");

    // Construct url and options in order to communicate with TMDb API
    const url = `https://api.themoviedb.org/3/search/movie?query=${newMovieName}&include_adult=false&language=en-US&page=1`;
    const options = {
        method: 'GET',
        headers: {
            accept: 'application/json',
            Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIzMTdjM2NkNzQyNDdkYzI0MmQ4NjEzOWM4NmMzMGNhZSIsIm5iZiI6MTc1NjU5NzkxOC4zMDMsInN1YiI6IjY4YjM4ZTllNDIxYjU2MzVlZDIwMDcwNiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.S1caKGOrUW2MN0kRo3H98-4kW0CB5hzzdBygAzD1vR8'
        }
    };

    // Wait for the response
    const movieRes = await fetch(url, options)
    const movieData = await movieRes.json();

    // Hide the loading container, header and make recommendation container visible
    loadingContainer.classList.toggle("hidden");
    recommendationContainer.classList.toggle("hidden");
    header.classList.toggle("hidden");

    // Add elements to the innerHTML of the recommendation container using the data retrieved
    recommendationContainer.innerHTML += 
        `<h2 id="movie-name">${movieObj.movieName}</h2>
        <img class="movie-poster" src="https://image.tmdb.org/t/p/w500${movieData.results[0].poster_path}" alt="The poster of the movie">
        <p id="movie-intro">${movieObj.movieIntro}</p>
        <button id="go-again-btn">Go Again</button>`;

    // Add event listener for the button 
    document.getElementById("go-again-btn").addEventListener("click", () =>{
        header.classList.toggle("hidden")
        recommendationContainer.classList.toggle("hidden");
        survey.classList.toggle("hidden");
        recommendationContainer.innerHTML = "";
    })
})



