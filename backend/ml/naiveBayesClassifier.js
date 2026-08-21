

const STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'for', 'in', 'on', 'at',
  'is', 'was', 'with', 'by', 'from', 'this', 'that'
]);

function tokenize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length > 1 && !STOPWORDS.has(tok));
}

class NaiveBayesClassifier {
  constructor() {
    this.reset();
  }

  reset() {
    this.categories = new Set();
    this.categoryDocCount = {}; 
    this.categoryWordCount = {}; // total word count per category
    this.wordCountByCategory = {}; // category -> { word -> count }
    this.vocabulary = new Set();
    this.totalDocs = 0;
    this.trained = false;
  }

  
  train(examples) {
    this.reset();

    for (const { text, category } of examples) {
      this.categories.add(category);
      this.categoryDocCount[category] = (this.categoryDocCount[category] || 0) + 1;
      this.categoryWordCount[category] = this.categoryWordCount[category] || 0;
      this.wordCountByCategory[category] = this.wordCountByCategory[category] || {};
      this.totalDocs += 1;

      const tokens = tokenize(text);
      for (const tok of tokens) {
        this.vocabulary.add(tok);
        this.wordCountByCategory[category][tok] =
          (this.wordCountByCategory[category][tok] || 0) + 1;
        this.categoryWordCount[category] += 1;
      }
    }

    this.trained = this.totalDocs > 0;
  }

  
  addExampleAndRetrain(text, category, allExamples) {
    allExamples.push({ text, category });
    this.train(allExamples);
  }

  
  predict(text) {
    if (!this.trained) {
      return { category: 'Other', confidence: 0, scores: {} };
    }

    const tokens = tokenize(text);
    const vocabSize = this.vocabulary.size || 1;
    const logScores = {};

    for (const category of this.categories) {
      const priorLogProb = Math.log(
        this.categoryDocCount[category] / this.totalDocs
      );
      let logProb = priorLogProb;

      for (const tok of tokens) {
        const wordCount = (this.wordCountByCategory[category][tok] || 0);
        // Laplace (add-one) smoothing
        const likelihood =
          (wordCount + 1) / (this.categoryWordCount[category] + vocabSize);
        logProb += Math.log(likelihood);
      }

      logScores[category] = logProb;
    }

    
    const maxLog = Math.max(...Object.values(logScores));
    let sumExp = 0;
    const scores = {};
    for (const [category, logProb] of Object.entries(logScores)) {
      const exp = Math.exp(logProb - maxLog);
      scores[category] = exp;
      sumExp += exp;
    }
    for (const category of Object.keys(scores)) {
      scores[category] = scores[category] / sumExp;
    }

    const bestCategory = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];

    return {
      category: bestCategory[0],
      confidence: Number(bestCategory[1].toFixed(3)),
      scores
    };
  }
}

module.exports = { NaiveBayesClassifier, tokenize };
