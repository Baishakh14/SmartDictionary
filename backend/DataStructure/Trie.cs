using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace backend.DataStructure
{
    public class Trie
    {
        public class Node
        {
            public string? BanglaMeaning;
            public Node []next = new Node[26];
            public int count = 0;
        }
        private Node root;
        public Trie()
        {
            root = new Node();
        }

        /// add Bangla meaning to trie;
        public void add(string s,string Meaning)
        {
            Node now = root;
            foreach(char it in s.ToLower())
            {
                int ind = it - 'a';
                if(now.next[ind] == null)
                {
                    now.next[ind] = new Node();
                }
                now = now.next[ind];
            }
            now.count++;
            now.BanglaMeaning = Meaning;
        }
        /// search bangla meaning through english word;
        public string? find(string s)
        {
            Node now = root;
            foreach(char it in s.ToLower())
            {
                int ind = it - 'a';
                if(now.next[ind] == null)
                {
                    return "Not Found";
                }
                now = now.next[ind];
            }
            if(now.count > 0) return now.BanglaMeaning;
            else return "Not Found";
        }
        public List<string>suggestion(string s)
        {
            Node now = root;
            List<string>ans = new List<string>();
            foreach(char it in s.ToLower())
            {
                int ind = it - 'a';
                if(now.next[ind] == null) return ans;
                now = now.next[ind];
            }
            collect(now,ans,s.ToLower());
            return ans;
        }
        void collect(Node now,List<string> ans,string s)
        {
            if(ans.Count >= 10) return;
            if(now.count > 0) ans.Add(s);
            
            for(int i = 0;i<26;i++)
            {
                if(now.next[i] != null)
                {
                    char c = (char)('a' + i);
                    if(ans.Count < 10)
                    collect(now.next[i],ans,s+c);
                    else return;
                }
            }
        }
    }
}