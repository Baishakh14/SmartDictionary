using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using backend.services;
using backend.DTO;
using backend.Models;
using System;
using static System.Console;
using backend.DataStructure;
namespace backend.Controller
{
    public class WordController
    {
        public static void mapWord(WebApplication app)
        {

            /// find all word;
            app.MapGet("/api/word", (WordServices service) =>
            {
                var ache = service.getAll().ToList();
                return Results.Ok(ache);
            });

            /// give a new data in database;
            app.MapPost("api/word", (WordDTO d, WordServices service) =>
            {
                Word w = new Word();
                w.Id = Guid.NewGuid();
                w.EnglishWord = d.EnglishWord;
                w.BanglaMeaning = d.BanglaMeaning;
                service.add(w);
                return Results.Ok("Word added successfully.");
            });

            /// find word by searching
            app.MapGet("/api/word/find", (string? s, Trie trie) =>
            {
                if (string.IsNullOrWhiteSpace(s))
                {
                    return Results.NotFound("Word Can't Empty");
                }
                string meaning = trie.find(s);
                if (meaning == "Not Found")
                {
                    return Results.NotFound("No Word Found With This Name");
                }
                return Results.Ok(meaning);
            });

            /// get the suggestion of word that start with the given word(taking first five);
            app.MapGet("/api/word/suggestion",(Trie trie,string? s) =>
            {
                if(string.IsNullOrWhiteSpace(s))
                {
                    return Results.BadRequest("Word Can't Be Empty");
                }
                var now = trie.suggestion(s);
                return Results.Ok(now);
            });
        }
    }
}