using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using backend.Data;
using backend.Models;
namespace backend.services
{
    public class WordServices
    {
        private readonly AppDbContext db;
        public WordServices(AppDbContext context)
        {
            db = context;
        }
        /// return database;
        public List<Word> getAll()
        {
            return db.Words.ToList();
        }
        /// adding word;
        public void add(Word word)
        {
            db.Words.Add(word);
            db.SaveChanges();
        }
        // find
        public Word? find(Guid id)
        {
            return db.Words.FirstOrDefault(c => c.Id == id);
        }
        /// delete;
        public void delete(Guid id)
        {
            var word = db.Words.FirstOrDefault(w => w.Id == id);

            if (word != null)
            {
                db.Words.Remove(word);
                db.SaveChanges();
            }
        }
    }
}