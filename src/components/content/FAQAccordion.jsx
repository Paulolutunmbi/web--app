import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

export default function FAQAccordion({ content }) {
  const [openIndex, setOpenIndex] = useState(null);

  // Dividir o conteúdo HTML em secções baseado nos <h2> (perguntas)
  const sections = content.split(/<h2>/i).filter(section => section.trim());
  
  // O primeiro section é o texto introdutório (antes do primeiro <h2>)
  const introduction = sections[0];
  
  // As restantes são perguntas/respostas
  const faqs = sections.slice(1).map(section => {
    // Extrair a pergunta (até ao </h2>)
    const questionMatch = section.match(/^(.*?)<\/h2>/i);
    const question = questionMatch ? questionMatch[1] : '';
    
    // O resto é a resposta
    const answer = section.replace(/^.*?<\/h2>/i, '').trim();
    
    return { question, answer };
  });

  const toggleAccordion = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="space-y-6">
      {/* Texto introdutório */}
      {introduction && (
        <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-6 rounded-lg border border-blue-200">
          <div className="flex items-start gap-3">
            <HelpCircle className="w-6 h-6 text-blue-600 mt-1 flex-shrink-0" />
            <div className="prose max-w-none text-blue-900" dangerouslySetInnerHTML={{ __html: introduction }} />
          </div>
        </div>
      )}

      {/* Acordeão de perguntas */}
      <div className="grid gap-4">
        {faqs.map((faq, index) => (
          <Card key={index} className={`border-2 transition-all duration-200 ${
            openIndex === index 
              ? 'border-blue-500 shadow-lg bg-blue-50' 
              : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
          }`}>
            <CardHeader 
              className="cursor-pointer select-none p-6 hover:bg-gray-50 transition-colors"
              onClick={() => toggleAccordion(index)}
            >
              <CardTitle className="flex items-center justify-between text-lg font-semibold">
                <span className="text-gray-800 pr-4">{faq.question}</span>
                <div className={`transition-transform duration-200 ${openIndex === index ? 'rotate-180' : ''}`}>
                  <ChevronDown className="w-6 h-6 text-blue-600" />
                </div>
              </CardTitle>
            </CardHeader>
            {openIndex === index && (
              <CardContent className="pt-0 px-6 pb-6">
                <div className="border-t pt-4">
                  <div className="prose max-w-none text-gray-700 leading-relaxed" dangerouslySetInnerHTML={{ __html: faq.answer }} />
                </div>
              </CardContent>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}