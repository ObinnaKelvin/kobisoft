import Image from 'next/image';
import React from 'react'
import Marquee from 'react-fast-marquee';

const tagsData = [
    {
       id: 1,
       name: 'Video & Motion Design',
       icon: <Image src={'/video.png'} width={30} height={70} alt='Video & Motion Design' />
    },
    {
       id: 2,
       name: 'Branding & Identity',
       icon: <Image src={'/branding.png'} width={30} height={70} alt='Branding & Identity' />
    },
    {
       id: 3,
       name: 'Logo Design',
       icon: <Image src={'/logod.png'} width={30} height={70} alt='Logo Design' />
    },
    {
       id: 4,
       name: 'UI/UX Design',
       icon: <Image src={'/ux.png'} width={30} height={70} alt='UI/UX Design' />
    },
    {
       id: 5,
       name: 'Web Development',
       icon: <Image src={'/code.png'} width={30} height={70} alt='Web Development' />
    },
    {
       id: 6,
       name: 'Mobile Apps (iOS / Android)',
       icon: <Image src={'/mobile.png'} width={30} height={70} alt='Mobile Apps (iOS / Android)' />
    },
    {
       id: 7,
       name: 'Cross‑Platform Apps',
       icon: <Image src={'/cross.png'} width={30} height={70} alt='Cross-Platform Apps' />
    },
    {
       id: 8,
       name: 'SEO (Technical & On‑Page)',
       icon: <Image src={'/search.png'} width={30} height={70} alt='SEO (Technical & On-Page)' />
    },
    {
       id: 9,
       name: 'Social Media',
       icon: <Image src={'/broadcast.png'} width={30} height={70} alt='Social Media' />
    },
    {
       id: 10,
       name: 'Email Marketing & Automation',
       icon: <Image src={'/emailmark.png'} width={30} height={70} alt='Email Marketing & Automation' />
    },
    {
       id: 11,
       name: 'Performance Optimization',
       icon: <Image src={'/thunder.png'} width={30} height={70} alt='Performance Optimization' />
    },
    {
       id: 12,
       name: 'DevOps & CI/CD',
       icon: <Image src={'/devops.png'} width={30} height={70} alt='DevOps & CI/CD' />
    },
    {
       id: 13,
       name: 'APIs & Integrations',
       icon: <Image src={'/cloud.png'} width={30} height={70} alt='APIs & Integrations' />
    },
    {
       id: 14,
       name: 'Data Visualization and Analytics',
       icon: <Image src={'/analytics.png'} width={30} height={70} alt='Data Visualization and Analytics' />
    },
    {
       id: 15,
       name: 'Chatbots',
       icon: <Image src={'/bot.png'} width={30} height={70} alt='Chatbots' />
    }
];

function Skills() {
  return (
    <div className='flex flex-col gap-[0px] w-full h-max'>
        <div className='flex flex-row 
        gap-[5px] xl:gap-[20px] lg:gap-[20px]
        w-full h-[80px] xl:h-[130px] lg:h-[130px]
        items-center justify-center'>
            <Marquee pauseOnHover={true} gradient={false} speed={70} direction='right'>
                {
                    tagsData.map((tag) => (
                        <div key={tag.id} className='flex flex-row items-center gap-[10px] border-1 
                        py-[10px] px-[30px] md:py-[20px] md:px-[50px] lg:py-[20px] lg:px-[50px] 
                        rounded-[3em] opacity-[60%] mx-[20px]'>
                        {tag.icon} {tag.name}
                        </div>
                    ))
                }
            </Marquee>
        </div>
        <div className='flex flex-row 
        gap-[5px] xl:gap-[20px] lg:gap-[20px]
        w-full h-[80px] xl:h-[130px] lg:h-[130px]
        items-center justify-center '>
            <Marquee pauseOnHover={true} gradient={false} speed={70} direction='left'>
                {
                    tagsData.map((tag) => (
                        <div key={tag.id} className='flex flex-row items-center gap-[10px] border-1 
                        py-[10px] px-[30px] md:py-[20px] md:px-[50px] lg:py-[20px] lg:px-[50px] 
                        rounded-[3em] opacity-[60%] mx-[20px]'>
                        {tag.icon} {tag.name}
                        </div>
                    ))
                }
            </Marquee>
        </div>

    </div>
  )
}

export default Skills