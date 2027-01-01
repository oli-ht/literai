import React from 'react';

const testimonials = [
  {
    quote: 'LiterAI has transformed how my students engage with reading. The short practice loops keep them willing to try again.',
    author: 'Sarah Johnson',
    role: '3rd Grade Teacher',
  },
  {
    quote: 'My daughter’s reading confidence improved because she can practice phonics and then talk about a story in the same place.',
    author: 'Michael Chen',
    role: 'Parent',
  },
  {
    quote: 'As a special education teacher, I appreciate that learners can choose a level and see their own progress without an account.',
    author: 'Emily Rodriguez',
    role: 'Special Education Teacher',
  },
];

const Testimonials = () => {
  return (
    <section className="bg-paper py-16">
      <div className="page-wrap">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-secondary">Classroom notes</p>
          <h2 className="mt-2 text-3xl font-bold text-ink">What people say</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {testimonials.map((testimonial) => (
            <article key={testimonial.author} className="card p-6">
              <p className="text-slate-700">“{testimonial.quote}”</p>
              <p className="mt-4 font-bold text-ink">{testimonial.author}</p>
              <p className="text-sm text-slate-500">{testimonial.role}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
