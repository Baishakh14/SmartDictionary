using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace backend.Models
{
    public class Word
    {
        public Guid Id {get;set;}
        public string? EnglishWord {get;set;}
        public string? BanglaMeaning {get;set;}

    }
}