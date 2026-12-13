import Image from 'next/image'
import Link from 'next/link'
import React from 'react'
import style from '../styles/launchbanner.module.css'

function LaunchBanner() {
  return (
    <div className='flex flex-col gap-3 items-center justify-center w-full xl:w-[80%] h-full md:h-[400px] lg:h-[400px] xl:h-[400px] px-[15px] md:px-[0px] lg:px-[0px] xl:px-[0px]'>
      <div className='flex flex-col-reverse md:flex-row lg:flex-row xl:flex-row gap-3 w-full md:w-[80%] lg:w-[80%] xl:w-[80%] bg-[#2D2D30] h-full md:h-[400px] lg:h-[400px] xl:h-[400px] rounded-[2em] overflow-hidden relative'>
        <div className='relative z-10 flex flex-col items-center justify-center text-white w-full md:w-[45%] lg:w-[40%] xl:w-[40%] h-full py-[40px] px-[30px] lg:px-[50px] xl:px-[50px]'>
          <div className='text-[26px] lg:text-[30px] xl:text-[30px]'>
            Ready To Launch Something <span className='font-bold'>Extraordinary?</span>
          </div>
          <div className='text-[#FFFFFF] flex gap-2 items-center justify-center cursor-pointer border-2 border-[#B11A3D] px-[40px] py-[10px] rounded-[12px] mt-[10px] w-[100%] '>
              <Link href={'/start-here'} className='cursor-pointer'>Start Here</Link>
          </div>
        </div>
        <div className='relative z-0 flex flex-col items-center justify-center text-white w-full md:w-[55%] lg:w-[60%] xl:w-[60%] h-full py-[40px] px-[50px] pointer-events-none'>
          <Image src={'/spiral.png'} width={900} height={1000} alt='Launch Banner Image' className={`${style.spiral} z-0 pointer-events-none absolute object-cover max-w-none w-[300px] sm:w-[340px] md:w-[550px] lg:w-[700px] xl:w-[900px] h-auto top-[-100px] right-[-100px] md:top-auto md:right-auto md:mr-[-180px] lg:mr-[-230px] xl:mr-[-270px]`} />
        </div>
      </div>
    </div>
  )
}

export default LaunchBanner