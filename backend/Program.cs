using backend.Data;
using Microsoft.EntityFrameworkCore;
using backend.services;
using backend.Controller;
using backend.DataStructure;
using System;
using static System.Console;
using CsvHelper;
using System.Globalization;
using System.Text;
using backend.Import;
using Microsoft.Extensions.DependencyInjection;
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins("http://127.0.0.1:5500")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// 1. Register Services

var connectionString = builder.Configuration.GetConnectionString("CloudConnection");

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseMySql(
        connectionString,
        ServerVersion.AutoDetect(connectionString)
    )
);
builder.Services.AddScoped<WordServices>();
builder.Services.AddSingleton<Trie>();
var app = builder.Build();

app.UseHttpsRedirection();
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseCors("AllowFrontend");
var trie = app.Services.GetRequiredService<Trie>(); /// trie class;
var wordService = app.Services.CreateScope();
var service = wordService.ServiceProvider.GetRequiredService<WordServices>();

var words = service.getAll().ToList(); /// database theke word ana;

 /// add to trie;
foreach(var it in words)
{
    trie.add(it.EnglishWord,it.BanglaMeaning);
}


// WriteLine(trie.find("apple"));
WordController.mapWord(app);

// 2. Configure Middleware

// app.UseHttpsRedirection();


            /// Adding file to database;
// using var scope = app.Services.CreateScope();

// var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

// ImportWord obj = new ImportWord(db);
// obj.Import();


app.Run();