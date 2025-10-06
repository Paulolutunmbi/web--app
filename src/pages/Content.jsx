import React, { useState, useEffect } from 'react';
import { SiteContent } from '@/api/entities';
import { useLocation } from 'react-router-dom';
import FAQAccordion from '../components/content/FAQAccordion';
import { Loader2, ServerCrash } from 'lucide-react';

export default function ContentPage() {
  const [content, setContent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const location = useLocation();

  const slug = new URLSearchParams(location.search).get('page');

  useEffect(() => {
    if (!slug) {
      setError("Nenhuma página especificada.");
      setIsLoading(false);
      return;
    }

    const fetchContent = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const contents = await SiteContent.filter({ slug: slug });
        if (contents.length > 0) {
          setContent(contents[0]);
        } else {
          setError(`Não foi encontrado conteúdo para a página "${slug}".`);
        }
      } catch (err) {
        setError("Ocorreu um erro ao carregar o conteúdo.");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchContent();
  }, [slug]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center">
        <ServerCrash className="w-16 h-16 mx-auto text-red-500 mb-4" />
        <h1 className="text-2xl font-bold mb-2">Erro ao Carregar Página</h1>
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-6 border-b-4 border-blue-600 pb-2">
          {content.title}
        </h1>
        {slug === 'help-center' ? (
          <FAQAccordion content={content.content} />
        ) : (
          <div 
            className="prose prose-lg max-w-none prose-p:text-gray-700 prose-headings:text-gray-900 prose-a:text-blue-600 hover:prose-a:text-blue-800"
            dangerouslySetInnerHTML={{ __html: content.content }} 
          />
        )}
      </div>
    </div>
  );
}