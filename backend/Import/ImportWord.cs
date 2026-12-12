using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using backend.Data;
using static System.Console;
using CsvHelper;
using Microsoft.AspNetCore.Mvc;
using backend.Controller;
using backend.services;
using backend.Models;

namespace backend.Import
{
    public class ImportWord
    {
        private AppDbContext db;
        public ImportWord(AppDbContext context)
        {
            db = context;
        }
        public void Import()
        {
            var path = "SeedData/words_utf8.csv";
            var options = new CsvReaderOptions
            {
                HasHeader = true
            };
            using var csv = CsvReader.FromFile(path, options);
            List<(string English, string meaning)> now = new List<(string, string)>();
            foreach (var it in csv)
            {
                var en = it.GetString(0).Trim().ToLower();
                var ban = it.GetString(1).Trim();
                if (string.IsNullOrWhiteSpace(en) || string.IsNullOrWhiteSpace(ban)) continue;
                bool ok = true;
                foreach (var c in en)
                {
                    int ind = c - 'a';
                    if (ind < 0 || ind > 25)
                    {
                        ok = false;
                        break;
                    }
                }
                if (!ok) continue;
                now.Add((en, ban));
            }

            foreach(var it in now)
            {
                Word word = new Word();
                word.Id = Guid.NewGuid();
                word.EnglishWord = it.English;
                word.BanglaMeaning = it.meaning;
                db.Words.Add(word);
            }
            db.SaveChanges();
        }
    }
}